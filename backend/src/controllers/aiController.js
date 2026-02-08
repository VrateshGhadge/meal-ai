const { GoogleGenAI } = require("@google/genai");
const Recipe = require("../models/recipe");
const MealPlan = require("../models/mealPlan");
require("dotenv").config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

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

const retry = async (fn, retries = 2, delay = 1000) => {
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

const generateRecipe = async (req, res) => {
  try {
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

    const response = await retry(() =>
      ai.models.generateContent({
        model: "gemma-3-27b-it",
        systemInstruction: `You are a professional chef creating recipes with accurate nutrition information.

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
1. title MUST be a COMPLETE, DESCRIPTIVE recipe name
2. If user specifies calorie/protein targets, your recipe MUST meet those targets
3. nutrition.calories must be a NUMBER
4. nutrition.protein must be a STRING with "g"
5. Calculate nutrition based on ACTUAL ingredient amounts
6. mealType must be: "breakfast", "lunch", or "dinner"

RESPOND WITH ONLY THE JSON - START WITH { AND END WITH }`,
        contents: [{ role: "user", parts: [{ text: enhancedPrompt }] }],
      })
    );

    let recipeData;
    let cleanText = response.text.trim()
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();
    cleanText = extractJSON(cleanText);

    try {
      recipeData = JSON.parse(cleanText);
      if (Array.isArray(recipeData)) recipeData = recipeData[0];
    } catch (parseError) {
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
    res.status(500).json({
      success: false,
      message: error.message || "Failed to generate recipe",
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

module.exports = { generateRecipe, toggleRecipeVisibility };