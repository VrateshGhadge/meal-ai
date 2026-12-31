const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { todayQuery, createPlanBody, planParams, addMealBody, mealParams } = require('../validation/mealPlanValidator');
const {
    createMealPlan,
    getMyMealPlans,
    getTodaysMeals,
    updateMeal,
    deleteMeal
} = require('../controllers/mealPlanController');

// All routes require authentication
router.use(authMiddleware);

// Get today's meals - CRITICAL: This is what frontend calls
router.get('/today', validate({ query: todayQuery }), getTodaysMeals);

// Create a new meal plan
router.post('/create-plan', validate({ body: createPlanBody }), createMealPlan);

// Get all meal plans for user
router.get('/', getMyMealPlans);

//Update a meal (add to plan) - mealPlanId should be in URL
router.post('/:mealPlanId/update', validate({ params: planParams, body: addMealBody }), updateMeal);

// Delete a specific meal from a plan
router.delete('/:mealPlanId/meals/:mealId', validate({ params: mealParams }), deleteMeal);

module.exports = router;