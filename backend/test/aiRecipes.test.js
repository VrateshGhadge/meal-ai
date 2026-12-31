const { test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
process.env.AI_DAILY_LIMIT = '6';
const { startApi, ai, aiSays, recipeReply } = require('./helpers');
const Recipe = require('../src/models/recipe');

let api, count = 0;
before(async () => { api = await startApi(); });
beforeEach(() => {
    ai.calls = 0;
    ai.reply = () => aiSays(recipeReply);
});
after(() => api.stop());

// A new user each time, so tests don't share the daily limit. All tests together
// must stay under the app's 20 AI requests a minute.
const newUser = () => api.signUp(`user${++count}`);
const generate = (user, prompt, date = '2026-01-01') =>
    api.call('POST', '/ai/generate-recipe', { token: user.token, body: { prompt, date } });
const newest = (result) => result.data.meals.at(-1).recipeId;

test('saves a complete recipe and adds it to the day', async () => {
    const result = await generate(await newUser(), 'chicken and rice');

    assert.equal(result.status, 201);
    assert.equal(result.data.date, '2026-01-01');
    assert.deepEqual(newest(result).nutrition, { calories: 520, protein: '33g', carbs: '48g', fat: '14g' });
    assert.equal(newest(result).isPublic, false);
});

test('tries the next model when a reply is unusable', async () => {
    const { carbs, ...noCarbs } = recipeReply.nutrition;
    const firstReplies = {
        'retired model': () => Response.json({ error: {} }, { status: 404 }),
        'missing carbs': () => aiSays({ ...recipeReply, nutrition: noCarbs }),
        'over the target, under 600 calories': () =>
            aiSays({ ...recipeReply, nutrition: { ...recipeReply.nutrition, calories: 900 } })
    };
    const user = await newUser();
    for (const [prompt, firstReply] of Object.entries(firstReplies)) {
        ai.calls = 0;
        ai.reply = (_, attempt) => attempt === 1 ? firstReply() : aiSays(recipeReply);
        const result = await generate(user, prompt);

        assert.equal(result.status, 201, prompt);
        assert.equal(ai.calls, 2, prompt);
        assert.equal(newest(result).nutrition.calories, 520, prompt);
    }
});

test('saves nothing when no model meets the target', async () => {
    const user = await newUser();
    const result = await generate(user, 'under 300 calories');

    assert.equal(result.status, 422);
    assert.match(result.message, /at most 300 calories/);
    assert.equal(await Recipe.countDocuments({ user: user.id }), 0);
});

test('hides AI account errors and does not sign the user out', async () => {
    ai.reply = () => Response.json({ error: { message: 'secret account details' } }, { status: 401 });
    const result = await generate(await newUser(), 'soup');

    assert.equal(result.status, 502); // the app treats a 401 as "signed out"
    assert.doesNotMatch(JSON.stringify(result), /secret/);
});

test('shares a repeated prompt between users but gives the same user something new', async () => {
    ai.reply = (prompt) => aiSays({ ...recipeReply, title: prompt.includes('different recipe from') ? 'Pho' : 'Lasagna' });
    const [first, second] = [await newUser(), await newUser()];

    assert.equal(newest(await generate(first, 'pasta')).title, 'Lasagna');
    assert.equal(newest(await generate(second, 'Pasta ')).title, 'Lasagna');
    assert.equal(ai.calls, 1, 'the second user got the saved answer');
    assert.equal(newest(await generate(first, 'pasta')).title, 'Pho');
});

test('keeps every recipe when several are generated at once', async () => {
    const user = await newUser();
    const results = await Promise.all(['one', 'two', 'three'].map(prompt => generate(user, prompt, '2026-07-07')));
    const plan = await api.call('GET', '/meal-plans/today?date=2026-07-07', { token: user.token });

    assert.deepEqual(results.map(result => result.status), [201, 201, 201]);
    assert.equal(plan.data.meals.length, 3);
});

test('checks the prompt before calling the AI', async () => {
    const user = await newUser();
    for (const prompt of ['  ', 'x'.repeat(501), { a: 1 }, undefined]) {
        assert.equal((await generate(user, prompt)).status, 400);
    }
    assert.equal(ai.calls, 0);
});
