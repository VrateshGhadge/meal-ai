const express = require("express");
const router = express.Router();
const { generateRecipe, toggleRecipeVisibility } = require("../controllers/aiController");
const authMiddleware = require('../middleware/authMiddleware');

// Generate recipe and add to meal plan
router.post("/generate-recipe", authMiddleware, generateRecipe);

// Toggle recipe public/private
router.patch("/recipes/:recipeId/visibility", authMiddleware, toggleRecipeVisibility);

module.exports = router;