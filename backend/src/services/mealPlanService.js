const MealPlan = require('../models/mealPlan');

// Used when the request doesn't say which day it is for the user.
const utcToday = () => new Date().toISOString().split('T')[0];

// Fill in the recipes and leave out meals whose recipe has been deleted.
async function withRecipes(query) {
    const plan = await query.populate('meals.recipeId');
    if (!plan) return null;

    const data = plan.toObject();
    data.meals = data.meals.filter(meal => meal.recipeId);
    return data;
}

const findPlan = (userId, date) => withRecipes(MealPlan.findOne({ userId, date }));

async function findOrCreatePlan(userId, date) {
    const { value, lastErrorObject } = await MealPlan.findOneAndUpdate(
        { userId, date },
        { $setOnInsert: { meals: [] } },
        { upsert: true, returnDocument: 'after', includeResultMetadata: true }
    );
    return { plan: value, created: !lastErrorObject.updatedExisting };
}

const pushMeal = (filter, { mealType, recipeId }, options) => withRecipes(MealPlan.findOneAndUpdate(
    filter,
    { $push: { meals: { mealType, recipeId, isCompleted: false } } },
    { returnDocument: 'after', runValidators: true, ...options }
));

// Creating the day's plan and adding the meal is one database operation, so
// requests that arrive together can't overwrite each other or fail.
const addMealToDate = (userId, date, meal) => pushMeal({ userId, date }, meal, { upsert: true });

const addMealToPlan = (userId, planId, meal) => pushMeal({ _id: planId, userId }, meal);

const removeMeal = (userId, planId, mealId) => withRecipes(MealPlan.findOneAndUpdate(
    { _id: planId, userId },
    { $pull: { meals: { _id: mealId } } },
    { returnDocument: 'after' }
));

const removeRecipeFromPlans = (recipeId) => MealPlan.updateMany(
    { 'meals.recipeId': recipeId },
    { $pull: { meals: { recipeId } } }
);

module.exports = {
    utcToday,
    findPlan,
    findOrCreatePlan,
    addMealToDate,
    addMealToPlan,
    removeMeal,
    removeRecipeFromPlans
};
