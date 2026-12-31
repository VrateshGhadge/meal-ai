const { z } = require('zod');
const { objectId, mealType, date } = require('./recipeValidator');

const todayQuery = z.object({ date: date.optional() });
const createPlanBody = z.object({ date });
const planParams = z.object({ mealPlanId: objectId('meal plan ID') });
const addMealBody = z.object({ mealType, recipeId: objectId('recipe ID') });
const mealParams = planParams.extend({ mealId: objectId('meal ID') });

module.exports = { todayQuery, createPlanBody, planParams, addMealBody, mealParams };
