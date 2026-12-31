const Recipe = require('../models/recipe');
const HttpError = require('../utils/HttpError');
const { visibleTo, findOwnRecipe } = require('../services/recipeService');
const { removeRecipeFromPlans } = require('../services/mealPlanService');

async function getAllRecipes(req, res) {
    const recipes = await Recipe.find(visibleTo(req.userId)).sort({ createdAt: -1 }); // Newest first
    res.json({ success: true, data: recipes });
}

async function getRecipe(req, res) {
    const recipe = await Recipe.findOne({ _id: req.valid.params.recipeId, ...visibleTo(req.userId) });
    if (!recipe) throw new HttpError(404, 'Recipe not found');
    res.json({ success: true, data: recipe });
}

async function deleteRecipe(req, res) {
    const recipe = await findOwnRecipe(req.valid.params.recipeId, req.userId);
    await recipe.deleteOne();
    await removeRecipeFromPlans(recipe._id);
    res.json({ success: true, message: 'Recipe deleted successfully' });
}

module.exports = { getAllRecipes, getRecipe, deleteRecipe };
