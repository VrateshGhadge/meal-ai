export type MealType = "breakfast" | "lunch" | "dinner";

export interface User {
  _id: string;
  email: string;
  username: string;
}

export interface Recipe {
  _id: string;
  title: string;
  ingredients: string[];
  steps: string[];
  mealType: MealType;
  nutrition: { calories: number; protein: string; carbs: string; fat: string };
  imageUrl?: string;
  isPublic?: boolean;
  isAiGenerated?: boolean;
  user?: string;
}

export interface Meal {
  _id: string;
  mealType: MealType;
  recipeId: Recipe;
  isCompleted: boolean;
}

export interface MealPlan {
  _id: string;
  date: string;
  userId: string;
  meals: Meal[];
}

export interface AuthResponse {
  success: boolean;
  msg?: string;
  message?: string;
  data: { token: string; user: User };
}

export interface ApiError {
  message: string;
  status?: number;
}
