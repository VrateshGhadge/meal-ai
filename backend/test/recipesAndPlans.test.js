const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startApi, recipeReply } = require('./helpers');
const Recipe = require('../src/models/recipe');
const MealPlan = require('../src/models/mealPlan');

let api, alice, bobby;
before(async () => {
    api = await startApi();
    alice = await api.signUp('alice');
    bobby = await api.signUp('bobby');
});
after(() => api.stop());

const nutrition = { calories: 500, protein: '30g', carbs: '40g', fat: '10g' };
const makeRecipe = async (fields) => String((await Recipe.create({ ...recipeReply, mealType: 'dinner', nutrition, ...fields }))._id);
const today = (user, date) => api.call('GET', `/meal-plans/today?date=${date}`, { token: user.token });
const makePlan = async (user, date) => (await api.call('POST', '/meal-plans/create-plan', { token: user.token, body: { date } })).data._id;
const addMeal = (user, planId, recipeId, mealType = 'dinner') =>
    api.call('POST', `/meal-plans/${planId}/update`, { token: user.token, body: { mealType, recipeId } });

test('private recipes stay private', async () => {
    const id = await makeRecipe({ user: alice.id });
    const plan = await makePlan(bobby, '2026-01-01');

    assert.equal((await api.call('GET', `/recipes/${id}`, { token: alice.token })).status, 200);
    assert.equal((await api.call('GET', `/recipes/${id}`, { token: bobby.token })).status, 404);
    assert.equal((await addMeal(bobby, plan, id)).status, 404);
    const library = await api.call('GET', '/recipes', { token: bobby.token });
    assert.ok(!library.data.some(recipe => recipe._id === id));
});

test('only the owner can change a recipe', async () => {
    const alices = await makeRecipe({ user: alice.id, isPublic: true });
    const library = await makeRecipe({ isPublic: true }); // no owner

    for (const id of [alices, library]) {
        assert.equal((await api.call('DELETE', `/recipes/${id}`, { token: bobby.token })).status, 403);
        const change = { token: bobby.token, body: { isPublic: false } };
        assert.equal((await api.call('PATCH', `/ai/recipes/${id}/visibility`, change)).status, 403);
    }
});

test('deleting a recipe removes it from every meal plan', async () => {
    const id = await makeRecipe({ user: alice.id, isPublic: true });
    const other = await makeRecipe({ isPublic: true });
    for (const user of [alice, bobby]) {
        const plan = await makePlan(user, '2026-02-02');
        await addMeal(user, plan, id);
        await addMeal(user, plan, other);
    }

    assert.equal((await api.call('DELETE', `/recipes/${id}`, { token: alice.token })).status, 200);
    assert.equal(await MealPlan.countDocuments({ 'meals.recipeId': id }), 0);
    assert.equal((await today(bobby, '2026-02-02')).data.meals.length, 1, 'other meals stay');
});

test('keeps one plan per day when requests arrive together', async () => {
    const plans = await Promise.all(Array.from({ length: 8 }, () => makePlan(alice, '2026-03-03')));
    assert.equal(new Set(plans).size, 1);

    const id = await makeRecipe({ isPublic: true });
    await Promise.all(Array.from({ length: 5 }, () => addMeal(alice, plans[0], id)));
    assert.equal((await today(alice, '2026-03-03')).data.meals.length, 5);
});

test('uses the date the browser sends', async () => {
    await makePlan(alice, '2026-04-04');
    assert.equal((await today(alice, '2026-04-04')).data.date, '2026-04-04');
    assert.equal((await today(alice, '2026-04-05')).data, null);
});

test('removes a single meal', async () => {
    const plan = await makePlan(alice, '2026-05-05');
    const id = await makeRecipe({ isPublic: true });
    await addMeal(alice, plan, id);
    const { data } = await addMeal(alice, plan, id);

    const path = `/meal-plans/${plan}/meals/${data.meals[0]._id}`;
    assert.equal((await api.call('DELETE', path, { token: bobby.token })).status, 404, 'not your plan');
    assert.equal((await api.call('DELETE', path, { token: alice.token })).data.meals.length, 1);
});

test('invalid input gives a 400, not a server error', async () => {
    const plan = await makePlan(alice, '2026-06-06');
    const id = await makeRecipe({ isPublic: true });

    assert.equal((await today(alice, '2026-02-30')).status, 400);
    assert.equal((await addMeal(alice, plan, 'abc')).status, 400);
    assert.equal((await addMeal(alice, 'abc', id)).status, 400);
    assert.equal((await addMeal(alice, plan, id, 'snack')).status, 400);
    assert.equal((await api.call('GET', '/recipes/abc', { token: alice.token })).status, 400);
    assert.equal((await api.call('DELETE', `/meal-plans/${plan}/meals/abc`, { token: alice.token })).status, 400);
});
