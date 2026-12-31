const Recipe = require('../models/recipe');
const MealPlan = require('../models/mealPlan');
const HttpError = require('../utils/HttpError');
const { visibleTo } = require('../services/recipeService');
const { utcToday, findPlan, findOrCreatePlan, addMealToPlan, removeMeal } = require('../services/mealPlanService');

async function createMealPlan(req, res) {
    const { plan, created } = await findOrCreatePlan(req.userId, req.valid.body.date);
    res.status(created ? 201 : 200).json({ success: true, data: plan });
}

async function getMyMealPlans(req, res) {
    const mealPlans = await MealPlan.find({ userId: req.userId }).sort({ date: 1 });
    res.json({ success: true, data: mealPlans });
}

async function getTodaysMeals(req, res) {
    const { date = utcToday() } = req.valid.query;
    res.json({ success: true, data: await findPlan(req.userId, date) });
}

async function updateMeal(req, res) {
    const { mealType, recipeId } = req.valid.body;

    // The response includes the full recipe, so only allow ones this user may see.
    if (!await Recipe.exists({ _id: recipeId, ...visibleTo(req.userId) })) {
        throw new HttpError(404, 'Recipe not found');
    }

    const mealPlan = await addMealToPlan(req.userId, req.valid.params.mealPlanId, { mealType, recipeId });
    if (!mealPlan) throw new HttpError(404, 'Meal plan not found');

    res.json({ success: true, message: 'Meal added successfully', data: mealPlan });
}

async function deleteMeal(req, res) {
    const { mealPlanId, mealId } = req.valid.params;

    const mealPlan = await removeMeal(req.userId, mealPlanId, mealId);
    if (!mealPlan) throw new HttpError(404, 'Meal plan not found');

    res.json({ success: true, data: mealPlan });
}

module.exports = {
    createMealPlan,
    getMyMealPlans,
    getTodaysMeals,
    updateMeal,
    deleteMeal
};
