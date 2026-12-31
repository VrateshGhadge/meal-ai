import { apiRequest } from "./client";
import { FALLBACK_IMAGE, todayISO } from "../lib/format";

// --- Backend shapes ---
interface BackendRecipe {
  _id: string;
  title: string;
  ingredients: string[];
  steps: string[];
  mealType: "breakfast" | "lunch" | "dinner";
  nutrition: {
    calories: number;
    protein: string;
    carbs: string;
    fat: string;
  };
  imageUrl?: string;
  isPublic?: boolean;
  isAiGenerated?: boolean;
}

interface BackendMeal {
  _id: string;
  mealType: "breakfast" | "lunch" | "dinner";
  recipeId: BackendRecipe;
  isCompleted: boolean;
}

interface BackendMealPlan {
  _id: string;
  date: string;
  meals: BackendMeal[];
}

// --- View models (used by the UI) ---
export interface Recipe {
  id: string;
  title: string;
  type: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  image: string;
  time: string;
  ingredients: string[];
  instructions: string[];
}

// A recipe as it appears inside a meal slot on the Today view.
export interface MealEntry {
  id: string; // meal entry _id (used for removal)
  recipe: Recipe;
}

export type TodaysMeals = {
  breakfast: MealEntry[];
  lunch: MealEntry[];
  dinner: MealEntry[];
};

const MEAL_TYPE_LABELS: Record<string, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
};

const parseGrams = (value: string | number | undefined): number => {
  if (typeof value === "number") return value;
  const match = String(value ?? "").match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : 0;
};

export function mapRecipe(r: BackendRecipe): Recipe {
  return {
    id: r._id,
    title: r.title,
    type: MEAL_TYPE_LABELS[r.mealType] || r.mealType || "Meal",
    calories: r.nutrition?.calories ?? 0,
    protein: parseGrams(r.nutrition?.protein),
    carbs: parseGrams(r.nutrition?.carbs),
    fat: parseGrams(r.nutrition?.fat),
    image: r.imageUrl || FALLBACK_IMAGE,
    time: r.mealType === "breakfast" ? "10 min" : r.mealType === "lunch" ? "15 min" : "25 min",
    ingredients: r.ingredients || [],
    instructions: r.steps || [],
  };
}

export function mapMealPlan(plan: BackendMealPlan): TodaysMeals {
  const byType: Record<string, MealEntry[]> = { breakfast: [], lunch: [], dinner: [] };
  for (const meal of plan.meals || []) {
    if (meal.recipeId && byType[meal.mealType]) {
      byType[meal.mealType].push({ id: meal._id, recipe: mapRecipe(meal.recipeId) });
    }
  }
  return { breakfast: byType.breakfast, lunch: byType.lunch, dinner: byType.dinner };
}

// --- Auth ---
export async function signin(email: string, password: string): Promise<string> {
  const data = await apiRequest<{ data: { token: string } }>("/auth/signin", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  const token = data.data?.token;
  if (!token) throw new Error("Sign in failed");
  localStorage.setItem("token", token);
  return token;
}

export async function signup(username: string, email: string, password: string): Promise<string> {
  const data = await apiRequest<{ data: { token: string } }>("/auth/signup", {
    method: "POST",
    body: { username, email, password },
    auth: false,
  });
  const token = data.data?.token;
  if (!token) throw new Error("Sign up failed");
  localStorage.setItem("token", token);
  return token;
}

export function isAuthenticated(): boolean {
  return !!localStorage.getItem("token");
}

// --- Recipes ---
export async function fetchRecipes(): Promise<Recipe[]> {
  const data = await apiRequest<{ data: BackendRecipe[] }>("/recipes");
  return (data.data || []).map(mapRecipe);
}

// --- Meal plans ---
async function fetchTodayPlan(): Promise<BackendMealPlan | null> {
  const res = await apiRequest<{ data: BackendMealPlan | null }>(`/meal-plans/today?date=${todayISO()}`);
  return res.data;
}

export async function fetchTodaysMeals(): Promise<TodaysMeals> {
  const plan = await fetchTodayPlan();
  if (!plan) return { breakfast: [], lunch: [], dinner: [] };
  return mapMealPlan(plan);
}

// Returns today's plan, creating it if there isn't one yet.
export async function createTodayPlan(): Promise<BackendMealPlan> {
  const res = await apiRequest<{ data: BackendMealPlan }>("/meal-plans/create-plan", {
    method: "POST",
    body: { date: todayISO() },
  });
  return res.data;
}

export async function addMealToToday(recipeId: string, mealType: string): Promise<void> {
  const plan = await createTodayPlan();
  await apiRequest(`/meal-plans/${plan._id}/update`, {
    method: "POST",
    body: { mealType, recipeId },
  });
}

export async function removeMealFromToday(mealEntryId: string): Promise<void> {
  const plan = await fetchTodayPlan();
  const meal = plan?.meals.find((m) => m._id === mealEntryId);
  if (!plan || !meal) return;
  await apiRequest(`/meal-plans/${plan._id}/meals/${meal._id}`, {
    method: "DELETE",
  });
}

// The backend also removes the recipe from every meal plan.
export async function deleteRecipe(recipeId: string): Promise<void> {
  await apiRequest(`/recipes/${recipeId}`, { method: "DELETE" });
}

export async function toggleRecipeVisibility(recipeId: string, isPublic: boolean): Promise<BackendRecipe> {
  const data = await apiRequest<{ success: boolean; data: BackendRecipe }>(`/ai/recipes/${recipeId}/visibility`, {
    method: "PATCH",
    body: { isPublic },
  });
  return data.data;
}

// --- AI generation ---
export async function generateRecipe(prompt: string): Promise<Recipe> {
  const data = await apiRequest<{ success: boolean; data: BackendMealPlan }>("/ai/generate-recipe", {
    method: "POST",
    body: { prompt, date: todayISO() },
  });
  const meals = data.data?.meals || [];
  const latest = meals[meals.length - 1];
  if (!latest?.recipeId) throw new Error("No recipe was generated");
  return mapRecipe(latest.recipeId);
}
