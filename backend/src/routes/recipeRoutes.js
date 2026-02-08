const express = require('express');
const router = express.Router();
const recipeController = require('../controllers/recipeController'); 
const authMiddleware  = require('../middleware/authMiddleware')

router.get('/', authMiddleware, recipeController.getAllRecipes);

if (recipeController.searchRecipe) {
    router.post('/search', recipeController.searchRecipe);
}

router.delete('/:recipeId', authMiddleware, recipeController.deleteRecipe);

module.exports = router;