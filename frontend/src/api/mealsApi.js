import apiClient from './client'; 

// Get today's meals
export const getTodayMeals = async () => {
  const response = await apiClient.get('/meal-plans/today');
  return response.data;
};

// Get all public recipes (for Library)
export const getAllRecipes = async () => {
  const response = await apiClient.get('/recipes');
  return response.data;
};

// Update a meal in the plan - mealPlanId should be in URL, not body
export const updateMeal = async (mealData) => {
  const { mealPlanId, ...bodyData } = mealData; // Extract mealPlanId from mealData
  const response = await apiClient.post(`/meal-plans/${mealPlanId}/update`, bodyData);
  return response.data;
};

// Delete a meal from the plan
export const deleteMealFromPlan = async (mealPlanId, mealId) => {
  const response = await apiClient.delete(`/meal-plans/${mealPlanId}/meals/${mealId}`);
  return response.data;
};

// Generate recipe with AI
export const generateRecipe = async (prompt) => {
  const response = await apiClient.post('/ai/generate-recipe', { prompt });
  return response.data;
};

// Toggle recipe visibility (share/unshare)
export const toggleRecipeVisibility = async (recipeId, isPublic) => {
  const response = await apiClient.patch(
    `/ai/recipes/${recipeId}/visibility`, 
    { isPublic }
  );
  return response.data;
};

// Create today's meal plan with required date field
export const createTodayPlan = async () => {
  const today = new Date().toISOString().split('T')[0]; // Format: "YYYY-MM-DD"
  const response = await apiClient.post('/meal-plans/create-plan', {
    date: today
  });
  return response.data;
};