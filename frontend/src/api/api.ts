import { apiRequest } from "./client";
import type { MealPlan, MealType, Recipe } from "../lib/types";
import { todayISO } from "../lib/format";

export async function addMealToToday(recipeId: string, mealType: MealType): Promise<void> {
  // Returns today's plan, creating it if there isn't one yet.
  const plan = await apiRequest<{ data: MealPlan }>("/meal-plans/create-plan", {
    method: "POST",
    body: { date: todayISO() },
  });
  await apiRequest(`/meal-plans/${plan.data._id}/update`, {
    method: "POST",
    body: { mealType, recipeId },
  });
}

// The backend also removes the recipe from every meal plan.
export async function deleteRecipe(recipeId: string): Promise<void> {
  await apiRequest(`/recipes/${recipeId}`, { method: "DELETE" });
}

export async function toggleRecipeVisibility(recipeId: string, isPublic: boolean): Promise<Recipe> {
  const res = await apiRequest<{ data: Recipe }>(`/ai/recipes/${recipeId}/visibility`, {
    method: "PATCH",
    body: { isPublic },
  });
  return res.data;
}
