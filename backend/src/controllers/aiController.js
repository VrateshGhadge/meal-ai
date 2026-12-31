const Recipe = require("../models/recipe");
const { generateRecipeData, getAiStatus } = require("../services/aiService");
const { resolveRecipeImage } = require("../services/recipeImageService");
const { addMealToDate, utcToday } = require("../services/mealPlanService");
const { findOwnRecipe } = require("../services/recipeService");

// Create a recipe from the user's prompt and add it to their day
const generateRecipe = async (req, res) => {
  const { prompt, date = utcToday() } = req.valid.body;

  const { photoQuery, imagePrompt, ...recipe } = await generateRecipeData(prompt, { userId: req.userId });
  const imageUrl = await resolveRecipeImage({ ...recipe, photoQuery, imagePrompt });

  const { _id: recipeId, mealType } = await Recipe.create({
    ...recipe,
    imageUrl,
    user: req.userId,
    isPublic: false,
    isAiGenerated: true
  });
  const mealPlan = await addMealToDate(req.userId, date, { mealType, recipeId });

  res.status(201).json({ success: true, message: "Recipe added to menu!", data: mealPlan });
};

const toggleRecipeVisibility = async (req, res) => {
  const { isPublic } = req.valid.body;

  const recipe = await findOwnRecipe(req.valid.params.recipeId, req.userId);
  recipe.isPublic = isPublic;
  await recipe.save();

  res.json({
    success: true,
    message: isPublic ? "Recipe is now public! 🌍" : "Recipe is now private 🔒",
    data: recipe
  });
};

const healthCheck = async (req, res) => {
  res.json(await getAiStatus());
};

module.exports = { generateRecipe, toggleRecipeVisibility, healthCheck };
