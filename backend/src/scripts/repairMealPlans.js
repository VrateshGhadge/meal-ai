// Fixes meal plans saved by older versions of the app:
//   - merges several plans for the same user and day into one
//   - moves meals from the old one-meal-per-plan format into the meals list
//   - removes meals whose recipe has been deleted
//   - creates the index that stops duplicate plans from coming back
//
// Only shows what it would do. Add --apply to do it; all plans are copied to a
// backup collection first.
const mongoose = require('mongoose');
require('dotenv').config();
const MealPlan = require('../models/mealPlan');
const Recipe = require('../models/recipe');

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'];

async function repair(apply) {
    // The old fields aren't in the schema any more, so read the documents directly.
    const collection = MealPlan.collection;
    const plans = await collection.find().sort({ createdAt: 1 }).toArray();
    const recipeIds = new Set((await Recipe.distinct('_id')).map(String));

    const byDay = Map.groupBy(plans, plan => `${plan.userId} ${plan.date}`);
    const changes = [];
    const totals = { extraPlans: 0, brokenMeals: 0, movedMeals: 0 };

    for (const [keep, ...extra] of byDay.values()) {
        const works = (meal) => recipeIds.has(String(meal.recipeId)) && MEAL_TYPES.includes(meal.mealType);
        const oldMeals = [keep, ...extra].filter(plan => plan.recipeId).map(({ mealType, recipeId }) => (
            { _id: new mongoose.Types.ObjectId(), mealType: String(mealType).toLowerCase(), recipeId, isCompleted: false }
        ));
        const otherMeals = [...oldMeals, ...extra.flatMap(plan => plan.meals ?? [])];
        const moved = otherMeals.filter(works);
        const broken = (keep.meals ?? []).filter(meal => !works(meal));

        totals.extraPlans += extra.length;
        totals.movedMeals += moved.length;
        totals.brokenMeals += broken.length + otherMeals.length - moved.length;

        if (broken.length) changes.push({ updateOne: {
            filter: { _id: keep._id },
            update: { $pull: { meals: { _id: { $in: broken.map(meal => meal._id) } } } }
        } });
        if (oldMeals.length || moved.length) changes.push({ updateOne: {
            filter: { _id: keep._id },
            update: { $push: { meals: { $each: moved } }, $unset: { mealType: '', recipeId: '' } }
        } });
        if (extra.length) changes.push({ deleteMany: { filter: { _id: { $in: extra.map(plan => plan._id) } } } });
    }

    console.log(`${plans.length} meal plans in ${mongoose.connection.name}`);
    console.log(`  duplicate plans to merge:           ${totals.extraPlans}`);
    console.log(`  meals to move into the kept plan:   ${totals.movedMeals}`);
    console.log(`  meals with a deleted recipe to drop: ${totals.brokenMeals}`);

    if (!apply) return console.log('Nothing was changed. Add --apply to make these changes.');

    if (changes.length) {
        const backup = `mealplans_backup_${Date.now()}`;
        await mongoose.connection.collection(backup).insertMany(plans);
        console.log(`Copied all plans to ${backup}`);
        await collection.bulkWrite(changes);
    }
    await MealPlan.createIndexes();
    console.log(`Done. ${await collection.countDocuments()} meal plans, one per user and day.`);
}

mongoose.connect(process.env.MONGO_URL, { autoIndex: false, autoCreate: false })
    .then(() => repair(process.argv.includes('--apply')))
    .catch((err) => {
        console.error('Repair failed:', err.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
