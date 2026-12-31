const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { MongoMemoryServer } = require('mongodb-memory-server-core');
const mongoose = require('mongoose');

const script = require.resolve('../src/scripts/repairMealPlans');
const id = () => new mongoose.Types.ObjectId();

let mongo, db;
before(async () => {
    mongo = await MongoMemoryServer.create();
    db = (await mongoose.connect(mongo.getUri('test'))).connection.db;
});
after(async () => {
    await mongoose.disconnect();
    await mongo.stop();
});

// Runs from this folder, which has no .env, against the in-memory database.
const repair = (...args) => promisify(execFile)(process.execPath, [script, ...args], {
    cwd: __dirname,
    env: { PATH: process.env.PATH, MONGO_URL: mongo.getUri('test') }
});

test('merges duplicate plans, drops broken meals and keeps a backup', async () => {
    const [user, soup, stew] = [id(), id(), id()];
    const meal = (mealType, recipeId) => ({ _id: id(), mealType, recipeId, isCompleted: false });
    await db.collection('recipes').insertMany([{ _id: soup }, { _id: stew }]);
    await db.collection('mealplans').insertMany([
        { userId: user, date: '2026-02-06', createdAt: new Date(1), meals: [meal('lunch', soup), meal('dinner', id())] },
        { userId: user, date: '2026-02-06', createdAt: new Date(2), meals: [meal('dinner', stew)] },
        { userId: user, date: '2026-02-07', createdAt: new Date(3), mealType: 'lunch', recipeId: soup } // old format
    ]);
    const plans = () => db.collection('mealplans').find().sort({ date: 1 }).toArray();
    const before = await plans();

    await repair();
    assert.deepEqual(await plans(), before, 'a preview changes nothing');

    await repair('--apply');
    const summary = (await plans()).map(plan => [plan.date, plan.meals.map(({ mealType }) => mealType)]);
    assert.deepEqual(summary, [['2026-02-06', ['lunch', 'dinner']], ['2026-02-07', ['lunch']]]);

    const backup = (await db.listCollections().toArray()).find(({ name }) => name.startsWith('mealplans_backup'));
    assert.equal(await db.collection(backup.name).countDocuments(), 3);
    await assert.rejects(db.collection('mealplans').insertOne({ userId: user, date: '2026-02-06' }), { code: 11000 });
});
