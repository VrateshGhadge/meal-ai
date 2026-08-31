const Recipe = require("../models/recipe");
const MealPlan = require("../models/mealPlan");
require("dotenv").config();

// Configuration
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "minimax/minimax-m3:free";
const CACHE_TTL = 3600000; // 1 hour
const REQUEST_TIMEOUT = 30000; // 30 seconds

// Rate limiting
const rateLimit = {
  requests: 0,
  lastReset: Date.now(),
  maxRequests: 20,
  resetInterval: 60000 // 1 minute
};

// Model fallback list (verified working with generic API calls)
const FALLBACK_MODELS = [
  "minimax/minimax-m3:free",
  "nvidia/nemotron-3-super-120b-a12b:free",
  "inclusionai/ling-3.0-flash-fin:free",
  "google/gemma-4-26b-a4b-it:free"
];

// Cache for recipe responses
const recipeCache = new Map();

// Recipe validation schema
const recipeSchema = {
  validate: (data) => {
    const required = ['title', 'ingredients', 'steps', 'mealType', 'nutrition'];
    if (!required.every(field => data[field] !== undefined)) {
      return { valid: false, error: "Missing required fields" };
    }
    
    if (typeof data.title !== 'string' || data.title.length < 5) {
      return { valid: false, error: "Title must be at least 5 characters" };
    }
    
    if (!Array.isArray(data.ingredients) || data.ingredients.length < 2) {
      return { valid: false, error: "At least 2 ingredients required" };
    }
    
    if (!Array.isArray(data.steps) || data.steps.length < 2) {
      return { valid: false, error: "At least 2 steps required" };
    }
    
    if (!['breakfast', 'lunch', 'dinner'].includes(data.mealType)) {
      return { valid: false, error: "Invalid meal type" };
    }
    
    if (!data.nutrition || typeof data.nutrition !== 'object') {
      return { valid: false, error: "Nutrition information required" };
    }
    
    if (typeof data.nutrition.calories !== 'number' || 
        data.nutrition.calories < 50 || 
        data.nutrition.calories > 2000) {
      return { valid: false, error: "Calories must be between 50 and 2000" };
    }
    
    const proteinPattern = /^\d+g$/;
    if (!proteinPattern.test(data.nutrition.protein)) {
      return { valid: false, error: "Protein must be in format: 'Xg'" };
    }
    
    return { valid: true };
  }
};

// Health check function
const checkOpenRouterHealth = async () => {
  try {
    const response = await fetch("https://openrouter.ai/api/v1/auth/key", {
      headers: { "Authorization": `Bearer ${OPENROUTER_API_KEY}` }
    });
    return response.ok;
  } catch {
    return false;
  }
};

// Image mapping function
const getRecipeImage = (title, mealType, ingredients = []) => {
  const titleLower = title.toLowerCase();
  const ingredientsText = ingredients.join(' ').toLowerCase();
  
  // Check ingredients first for better matching
  if (ingredientsText.includes('egg') && ingredientsText.includes('toast')) {
    return "https://images.unsplash.com/photo-1582169296194-e4d644c48063?w=800&q=80";
  }
  if (ingredientsText.includes('pancake') || titleLower.includes('pancake')) {
    return "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=800&q=80";
  }
  if (ingredientsText.includes('oatmeal') || ingredientsText.includes('oats')) {
    return "https://images.unsplash.com/photo-1517673132405-a56a62b18caf?w=800&q=80";
  }
  if (ingredientsText.includes('smoothie') || titleLower.includes('smoothie')) {
    return "https://images.unsplash.com/photo-1577805947697-89e18249d767?w=800&q=80";
  }
  if (ingredientsText.includes('avocado') && ingredientsText.includes('toast')) {
    return "https://images.unsplash.com/photo-1541519227354-08fa5d50c44d?w=800&q=80";
  }
  if (ingredientsText.includes('salmon') || titleLower.includes('salmon')) {
    return "https://images.unsplash.com/photo-1748712831461-9fbf45338e13?w=800&q=80";
  }
  if (ingredientsText.includes('chicken breast') || ingredientsText.includes('chicken')) {
    return "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=800&q=80";
  }
  if (ingredientsText.includes('beef') || ingredientsText.includes('steak')) {
    return "https://images.unsplash.com/photo-1600891964092-4316c288032e?w=800&q=80";
  }
  if (ingredientsText.includes('shrimp') || ingredientsText.includes('prawn')) {
    return "https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=800&q=80";
  }
  if (ingredientsText.includes('pasta') || ingredientsText.includes('spaghetti') || titleLower.includes('carbonara')) {
    return "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=800&q=80";
  }
  if (ingredientsText.includes('curry') || titleLower.includes('curry')) {
    return "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=800&q=80";
  }
  if (ingredientsText.includes('taco') || titleLower.includes('taco')) {
    return "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=800&q=80";
  }
  if (ingredientsText.includes('ramen') || ingredientsText.includes('noodle')) {
    return "https://images.unsplash.com/photo-1623341214825-9f4f963727da?w=800&q=80";
  }
  if ((ingredientsText.includes('salad') || titleLower.includes('salad')) && ingredientsText.includes('avocado')) {
    return "https://www.ketofocus.com/wp-content/uploads/keto-avocado-cucumber-salad-2.jpg.webp";
  }
  if (ingredientsText.includes('quinoa') || titleLower.includes('buddha') || titleLower.includes('bowl')) {
    return "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80";
  }
  if (ingredientsText.includes('hummus')) {
    return "https://images.unsplash.com/photo-1768812910769-d037b90aee77?w=800&q=80";
  }
  
  const mealTypeImages = {
    breakfast: "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=800&q=80",
    lunch: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80",
    dinner: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80"
  };
  
  return mealTypeImages[mealType] || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80";
};

const cleanMarkdown = (text) => {
  if (!text) return text;
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/`(.+?)`/g, '$1')
    .trim();
};

const extractNutritionFromPrompt = (prompt) => {
  const promptLower = prompt.toLowerCase();
  let targetCalories = null;
  let targetProtein = null;
  let calorieLimit = null;
  
  const underCalMatch = promptLower.match(/(?:under|below|less than)\s*(\d+)\s*(?:cal|kcal|calories?)/);
  if (underCalMatch) {
    calorieLimit = parseInt(underCalMatch[1]);
    targetCalories = Math.round(calorieLimit * 0.9);
  }
  
  if (!targetCalories) {
    const calorieMatch = promptLower.match(/(\d+)\s*(?:cal|kcal|calories?)/);
    if (calorieMatch) {
      targetCalories = parseInt(calorieMatch[1]);
    }
  }
  
  const proteinMatch = promptLower.match(/(\d+)\s*(?:g|grams?)\s*protein/);
  if (proteinMatch) {
    targetProtein = parseInt(proteinMatch[1]);
  }
  
  const isHighProtein = promptLower.includes('high protein');
  const isLowCalorie = promptLower.includes('low calorie');
  
  return { 
    targetCalories, 
    targetProtein, 
    isHighProtein, 
    isLowCalorie,
    calorieLimit 
  };
};

const generateTitleFromIngredients = (ingredients, mealType) => {
  const ingredientsText = ingredients.join(' ').toLowerCase();
  
  if (ingredientsText.includes('egg') && ingredientsText.includes('spinach')) {
    return `Spinach & Egg ${mealType.charAt(0).toUpperCase() + mealType.slice(1)}`;
  }
  if (ingredientsText.includes('egg') && ingredientsText.includes('avocado')) {
    return `Avocado & Eggs ${mealType.charAt(0).toUpperCase() + mealType.slice(1)}`;
  }
  if (ingredientsText.includes('egg') && ingredientsText.includes('toast')) {
    return `Eggs on Toast`;
  }
  if (ingredientsText.includes('oatmeal') || ingredientsText.includes('oats')) {
    return `Healthy Oatmeal Bowl`;
  }
  if (ingredientsText.includes('smoothie')) {
    return `Nutritious Smoothie Bowl`;
  }
  if (ingredientsText.includes('chicken') && ingredientsText.includes('salad')) {
    return `Grilled Chicken Salad`;
  }
  if (ingredientsText.includes('chicken') && ingredientsText.includes('rice')) {
    return `Chicken & Rice Bowl`;
  }
  if (ingredientsText.includes('salmon')) {
    return `Baked Salmon Dinner`;
  }
  if (ingredientsText.includes('pasta')) {
    return `Healthy Pasta Dish`;
  }
  if (ingredientsText.includes('quinoa')) {
    return `Quinoa Power Bowl`;
  }
  
  const mainIngredients = ingredients
    .slice(0, 3)
    .map(ing => {
      const words = ing.split(' ');
      return words[words.length - 1];
    })
    .filter(ing => ing.length > 3)
    .slice(0, 2);
  
  if (mainIngredients.length >= 2) {
    return `${mainIngredients[0].charAt(0).toUpperCase() + mainIngredients[0].slice(1)} & ${mainIngredients[1].charAt(0).toUpperCase() + mainIngredients[1].slice(1)}`;
  } else if (mainIngredients.length === 1) {
    return `${mainIngredients[0].charAt(0).toUpperCase() + mainIngredients[0].slice(1)} ${mealType.charAt(0).toUpperCase() + mealType.slice(1)}`;
  }
  
  return `Healthy ${mealType.charAt(0).toUpperCase() + mealType.slice(1)} Recipe`;
};

const retry = async (fn, retries = 3, delay = 1000) => {
  try {
    return await fn();
  } catch (err) {
    if (retries === 0) throw err;
    await new Promise(res => setTimeout(res, delay));
    return retry(fn, retries - 1, delay * 2);
  }
};

const extractJSON = (text) => {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return jsonMatch[0];
  }
  return text;
};

const parseRecipeFromMarkdown = (text, prompt) => {
  const lines = text.split('\n').filter(line => line.trim());
  const ingredients = [];
  const steps = [];
  let inIngredientsSection = false;
  let inInstructionsSection = false;
  
  for (let line of lines) {
    line = line.trim();
    
    if (line.toLowerCase().includes('ingredient')) {
      inIngredientsSection = true;
      inInstructionsSection = false;
      continue;
    }
    
    if (line.toLowerCase().includes('instruction') || 
        line.toLowerCase().includes('steps:') ||
        line.toLowerCase().includes('directions')) {
      inIngredientsSection = false;
      inInstructionsSection = true;
      continue;
    }
    
    if (line.startsWith('#') || line.startsWith('**') || line.length < 3) continue;
    
    if (inIngredientsSection && (line.startsWith('*') || line.startsWith('-'))) {
      const ingredient = line.replace(/^[\*\-]\s*/, '').trim();
      if (ingredient && !ingredient.toLowerCase().startsWith('for the')) {
        ingredients.push(ingredient);
      }
    }
    
    if (inInstructionsSection && (line.startsWith('*') || line.startsWith('-') || line.match(/^\d+\./))) {
      const step = line.replace(/^[\*\-]\s*/, '').replace(/^\d+\.\s*/, '').trim();
      if (step && step.length > 10) {
        steps.push(step);
      }
    }
  }
  
  let mealType = 'dinner';
  const promptLower = prompt.toLowerCase();
  if (promptLower.includes('breakfast')) mealType = 'breakfast';
  else if (promptLower.includes('lunch')) mealType = 'lunch';
  
  const titleMatch = text.match(/^##?\s*(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim().replace(/[*_]/g, '').split('-')[0].trim() : 
                `${mealType.charAt(0).toUpperCase() + mealType.slice(1)} Recipe`;
  
  return {
    title,
    ingredients: ingredients.length > 0 ? ingredients : ["Missing ingredients - please regenerate"],
    steps: steps.length > 0 ? steps : ["Missing steps - please regenerate"],
    mealType
  };
};

// Core OpenRouter API call with timeout
const callOpenRouter = async (prompt, model, useCache = true) => {
  // Validate API key
  if (!OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is not set in environment variables");
  }

  // Check cache
  const cacheKey = `${model}:${prompt}`;
  if (useCache && recipeCache.has(cacheKey)) {
    const cached = recipeCache.get(cacheKey);
    if (Date.now() - cached.timestamp < CACHE_TTL) {
      console.log('Returning cached recipe for:', prompt.substring(0, 50) + '...');
      return cached.data;
    } else {
      recipeCache.delete(cacheKey);
    }
  }

  // Check rate limit
  const now = Date.now();
  if (now - rateLimit.lastReset > rateLimit.resetInterval) {
    rateLimit.requests = 0;
    rateLimit.lastReset = now;
  }
  
  if (rateLimit.requests >= rateLimit.maxRequests) {
    throw new Error("Rate limit exceeded. Please wait a moment and try again.");
  }
  rateLimit.requests++;

  // Create abort controller for timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.APP_URL || "http://localhost:3000",
        "X-Title": "Recipe Generator"
      },
      body: JSON.stringify({
        model: model,
        messages: [
          {
            role: "system",
            content: `You are a professional chef creating recipes with accurate nutrition information.

RESPOND WITH ONLY A JSON OBJECT - NO markdown, NO explanations, NO extra text.

REQUIRED FORMAT:
{
  "title": "Full Recipe Name (NOT just one word!)",
  "ingredients": ["1 cup flour", "2 eggs", "1 tsp salt"],
  "steps": ["Preheat oven to 350F", "Mix ingredients together", "Bake for 20 minutes"],
  "mealType": "breakfast",
  "nutrition": {
    "calories": 280,
    "protein": "15g"
  }
}

CRITICAL RULES:
1. title MUST be a COMPLETE, DESCRIPTIVE recipe name (at least 5 characters)
2. If user specifies calorie/protein targets, your recipe MUST meet those targets
3. nutrition.calories must be a NUMBER between 50-2000
4. nutrition.protein must be a STRING with "g" (e.g., "15g")
5. Calculate nutrition based on ACTUAL ingredient amounts
6. mealType must be: "breakfast", "lunch", or "dinner"

RESPOND WITH ONLY THE JSON - START WITH { AND END WITH }`,
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text();
      let errorMessage = `OpenRouter error ${response.status}: ${errText}`;
      
      // Map status codes to user-friendly messages
      const statusMessages = {
        429: "Rate limit reached. Please wait a moment and try again.",
        401: "Invalid API key. Please check your configuration.",
        403: "Access denied. Please check your API key permissions.",
        503: "Service temporarily unavailable. Please try again later."
      };
      
      if (statusMessages[response.status]) {
        errorMessage = statusMessages[response.status];
      }
      
      throw new Error(errorMessage);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new Error("No content returned from OpenRouter");

    // Cache the result
    if (useCache) {
      recipeCache.set(cacheKey, {
        data: { text },
        timestamp: Date.now()
      });
    }

    return { text };
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request timeout - please try again');
    }
    throw error;
  }
};

// Retry with fallback models
const retryWithFallback = async (prompt, models) => {
  let lastError = null;
  
  for (const model of models) {
    try {
      console.log(`Attempting with model: ${model}`);
      const result = await callOpenRouter(prompt, model, true);
      return result;
    } catch (error) {
      console.warn(`Model ${model} failed:`, error.message);
      lastError = error;
      
      // If it's a rate limit or auth error, don't try other models
      if (error.message.includes('Rate limit') || 
          error.message.includes('API key') || 
          error.message.includes('Access denied')) {
        break;
      }
      
      // Wait before trying next model
      await new Promise(res => setTimeout(res, 1000));
      continue;
    }
  }
  
  throw lastError || new Error("All models failed to generate recipe");
};

// Main recipe generation function
const generateRecipe = async (req, res) => {
  try {
    // Check API health first
    const isHealthy = await checkOpenRouterHealth();
    if (!isHealthy) {
      console.warn('OpenRouter health check failed');
    }

    const userId = req.user?.id || req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: User ID not found in token"
      });
    }

    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: "Prompt is required",
      });
    }

    const nutritionTargets = extractNutritionFromPrompt(prompt);

    let enhancedPrompt = prompt;
    if (nutritionTargets.targetCalories) {
      enhancedPrompt += `\n\nIMPORTANT: This recipe MUST have approximately ${nutritionTargets.targetCalories} calories (${nutritionTargets.calorieLimit ? `under ${nutritionTargets.calorieLimit}` : 'target'}).`;
    }
    if (nutritionTargets.targetProtein) {
      enhancedPrompt += `\n\nIMPORTANT: This recipe MUST have approximately ${nutritionTargets.targetProtein}g of protein.`;
    }
    if (nutritionTargets.isHighProtein) {
      enhancedPrompt += `\n\nIMPORTANT: This must be a HIGH PROTEIN recipe (35g+ protein).`;
    }

    // Use retry with fallback models
    const models = [OPENROUTER_MODEL, ...FALLBACK_MODELS.filter(m => m !== OPENROUTER_MODEL)];
    const response = await retryWithFallback(enhancedPrompt, models);

    let recipeData;
    let cleanText = response.text.trim()
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();
    cleanText = extractJSON(cleanText);

    try {
      recipeData = JSON.parse(cleanText);
      if (Array.isArray(recipeData)) recipeData = recipeData[0];
      
      // Validate the recipe data
      const validation = recipeSchema.validate(recipeData);
      if (!validation.valid) {
        console.warn('Recipe validation failed:', validation.error);
        recipeData = parseRecipeFromMarkdown(response.text, prompt);
      }
    } catch (parseError) {
      console.warn('JSON parsing failed, falling back to markdown parsing');
      recipeData = parseRecipeFromMarkdown(response.text, prompt);
    }

    let ingredients = recipeData.ingredients || [];
    if (Array.isArray(ingredients)) {
      ingredients = ingredients.map(ing => {
        if (typeof ing === 'string') return ing;
        if (typeof ing === 'object' && ing !== null) {
          const { quantity = '', unit = '', item = '', name = '' } = ing;
          return `${quantity} ${unit} ${item || name}`.trim();
        }
        return String(ing);
      }).filter(ing => ing && ing.length > 2);
    }

    let steps = recipeData.steps || recipeData.instructions || [];
    if (Array.isArray(steps)) {
      steps = steps.map(step => {
        if (typeof step === 'string') return step;
        if (typeof step === 'object' && step !== null) {
          return step.instruction || step.text || step.step || '';
        }
        return String(step);
      }).filter(step => step && step.length > 5);
    }

    const cleanedIngredients = ingredients.map(ing => cleanMarkdown(ing));
    const cleanedSteps = steps.map(step => cleanMarkdown(step));

    let nutrition;
    if (recipeData.nutrition && recipeData.nutrition.calories) {
      nutrition = {
        calories: Math.round(recipeData.nutrition.calories),
        protein: recipeData.nutrition.protein || "20g",
        carbs: recipeData.nutrition.carbs || "30g",
        fat: recipeData.nutrition.fat || "15g"
      };
    } else if (nutritionTargets.targetCalories || nutritionTargets.targetProtein) {
      nutrition = {
        calories: nutritionTargets.targetCalories || 400,
        protein: nutritionTargets.targetProtein ? `${nutritionTargets.targetProtein}g` : "20g",
        carbs: "30g",
        fat: "15g"
      };
    } else {
      nutrition = {
        calories: 400,
        protein: "20g",
        carbs: "30g",
        fat: "15g"
      };
    }

    let title = cleanMarkdown(recipeData.title || recipeData.recipeName || "");
    const badTitles = ['Low', 'High', 'Recipe', 'Breakfast Recipe', 'Lunch Recipe', 'Dinner Recipe', 
                       'Healthy Recipe', 'Low Calorie', 'High Protein', 'Meal'];
    
    if (!title || title.length < 8 || badTitles.some(bad => title === bad)) {
      title = generateTitleFromIngredients(cleanedIngredients, recipeData.mealType || 'dinner');
    }

    const normalizedRecipe = {
      title: title,
      ingredients: cleanedIngredients,
      steps: cleanedSteps,
      mealType: (recipeData.mealType || "dinner").toLowerCase(),
      nutrition: nutrition,
      isAiGenerated: true,
    };

    if (!normalizedRecipe.title || cleanedIngredients.length === 0 || cleanedSteps.length === 0) {
      throw new Error("AI response missing required fields");
    }

    const today = new Date().toISOString().split('T')[0];
    const imageUrl = getRecipeImage(normalizedRecipe.title, normalizedRecipe.mealType, cleanedIngredients);

    const newRecipe = await Recipe.create({
      ...normalizedRecipe,
      user: userId,
      isPublic: false,
      imageUrl,
      isAiGenerated: true,
    });

    let mealPlan = await MealPlan.findOne({ userId, date: today });

    if (!mealPlan) {
      mealPlan = await MealPlan.create({
        userId,
        date: today,
        meals: []
      });
    }

    mealPlan.meals.push({
      mealType: normalizedRecipe.mealType,
      recipeId: newRecipe._id,
      isCompleted: false
    });

    await mealPlan.save();
    await mealPlan.populate('meals.recipeId');

    res.status(201).json({
      success: true,
      message: "Recipe added to menu!",
      data: mealPlan
    });

  } catch (error) {
    console.error("AI Generation Error:", error);
    
    // Map common errors to appropriate status codes
    let statusCode = 500;
    let message = error.message || "Failed to generate recipe";
    
    if (error.message.includes('Rate limit')) {
      statusCode = 429;
    } else if (error.message.includes('API key') || error.message.includes('Access denied')) {
      statusCode = 401;
    } else if (error.message.includes('timeout')) {
      statusCode = 504;
    }
    
    res.status(statusCode).json({
      success: false,
      message: message,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
  }
};

const toggleRecipeVisibility = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { recipeId } = req.params;
    const { isPublic } = req.body;

    const recipe = await Recipe.findById(recipeId);

    if (!recipe) {
      return res.status(404).json({ success: false, message: "Recipe not found" });
    }

    if (recipe.user.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: "Not your recipe" });
    }

    recipe.isPublic = isPublic;
    await recipe.save();

    res.status(200).json({
      success: true,
      message: isPublic ? "Recipe is now public! 🌍" : "Recipe is now private 🔒",
      data: recipe
    });

  } catch (error) {
    console.error("Toggle error:", error);
    res.status(500).json({ success: false, message: "Failed to update visibility" });
  }
};

// Health check endpoint
const healthCheck = async (req, res) => {
  try {
    const isHealthy = await checkOpenRouterHealth();
    res.status(200).json({
      status: isHealthy ? 'healthy' : 'degraded',
      api: 'openrouter',
      model: OPENROUTER_MODEL,
      cacheSize: recipeCache.size,
      rateLimit: {
        requests: rateLimit.requests,
        maxRequests: rateLimit.maxRequests,
        resetIn: Math.max(0, rateLimit.resetInterval - (Date.now() - rateLimit.lastReset))
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
};

// Clear cache endpoint (for admin use)
const clearCache = async (req, res) => {
  try {
    recipeCache.clear();
    res.status(200).json({
      success: true,
      message: "Cache cleared successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to clear cache"
    });
  }
};

module.exports = { 
  generateRecipe, 
  toggleRecipeVisibility,
  healthCheck,
  clearCache
};
