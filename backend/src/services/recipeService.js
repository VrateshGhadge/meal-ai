const Recipe = require('../models/recipe');
const HttpError = require('../utils/HttpError');

// Filter for the recipes a user may see: their own and public ones.
const visibleTo = (userId) => ({ $or: [{ user: userId }, { isPublic: true }] });

// Load a recipe the user wants to change. Library recipes have no owner, so nobody can.
async function findOwnRecipe(recipeId, userId) {
    const recipe = await Recipe.findById(recipeId);
    if (!recipe) throw new HttpError(404, 'Recipe not found');
    if (String(recipe.user) !== userId) throw new HttpError(403, 'You can only change your own recipes');
    return recipe;
}

module.exports = { visibleTo, findOwnRecipe };
