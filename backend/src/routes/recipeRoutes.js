const express = require('express');
const router = express.Router();
const recipeController = require('../controllers/recipeController'); 
const authMiddleware  = require('../middleware/authMiddleware')
const validate = require('../middleware/validate')
const { recipeParams } = require('../validation/recipeValidator')

router.get('/', authMiddleware, recipeController.getAllRecipes);

router.get('/:recipeId', authMiddleware, validate({ params: recipeParams }), recipeController.getRecipe);

router.delete('/:recipeId', authMiddleware, validate({ params: recipeParams }), recipeController.deleteRecipe);

module.exports = router;