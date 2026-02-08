const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
    createMealPlan,
    getMyMealPlans,
    getTodaysMeals,
    updateMeal,
    deleteMealPlan
} = require('../controllers/mealPlanController');

// All routes require authentication
router.use(authMiddleware);

// Get today's meals - CRITICAL: This is what frontend calls
router.get('/today', getTodaysMeals);

// Create a new meal plan
router.post('/create-plan', createMealPlan);

// Get all meal plans for user
router.get('/', getMyMealPlans);

//Update a meal (add to plan) - mealPlanId should be in URL
router.post('/:mealPlanId/update', updateMeal);

// Delete a specific meal from a plan
router.delete('/:mealPlanId/meals/:mealId', deleteMealPlan);

module.exports = router;