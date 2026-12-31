const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
process.env.AI_DAILY_LIMIT = '2';
const { startApi, ai, aiSays, recipeReply } = require('./helpers');

let api;
before(async () => { api = await startApi(); });
after(() => api.stop());

test('limits AI recipes per user and does not count failures', async () => {
    const [alice, bobby] = [await api.signUp('alice'), await api.signUp('bobby')];
    const generate = async (user, prompt) =>
        (await api.call('POST', '/ai/generate-recipe', { token: user.token, body: { prompt } })).status;

    ai.reply = () => new Response('{}', { status: 401 });
    assert.equal(await generate(alice, 'fails'), 502);

    ai.reply = () => aiSays(recipeReply);
    assert.deepEqual([await generate(alice, 'one'), await generate(alice, 'two'), await generate(alice, 'three')], [201, 201, 429]);
    assert.equal(await generate(bobby, 'four'), 201);
});
