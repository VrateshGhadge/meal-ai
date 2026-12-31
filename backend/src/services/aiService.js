const { z } = require("zod");
const HttpError = require("../utils/HttpError");
const { mealType } = require("../validation/recipeValidator");
const { parseTargets, describeTargets, findMissedTarget } = require("./nutritionTargets");

const OPENROUTER_URL = "https://openrouter.ai/api/v1";
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "google/gemma-4-26b-a4b-it:free";
const REQUEST_TIMEOUT = 30000; // 30 seconds
const HEALTH_TIMEOUT = 5000;
const CACHE_TTL = 3600000; // 1 hour
const CACHE_MAX = 100; // recipes

// Rate limiting
const rateLimit = {
  requests: 0,
  lastReset: Date.now(),
  maxRequests: 20,
  resetInterval: 60000 // 1 minute
};

// Free models, tried in order until one returns a usable recipe. Free models get
// retired without notice, so if generation starts failing, check this list
// against https://openrouter.ai/models?max_price=0. Pick ones that let reasoning
// be turned off (see callOpenRouter).
const FALLBACK_MODELS = [
  "google/gemma-4-26b-a4b-it:free",
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "particle-ai/particle-1:free"
];

const SYSTEM_PROMPT = `You are a professional chef creating recipes with accurate nutrition information.

RESPOND WITH ONLY A JSON OBJECT - NO markdown, NO explanations, NO extra text.

REQUIRED FORMAT:
{
  "title": "Full Recipe Name (NOT just one word!)",
  "ingredients": ["1 cup flour", "2 eggs", "1 tsp salt"],
  "steps": ["Preheat oven to 350F", "Mix ingredients together", "Bake for 20 minutes"],
  "mealType": "breakfast",
  "nutrition": {
    "calories": 280,
    "protein": "15g",
    "carbs": "32g",
    "fat": "9g"
  },
  "imagePrompt": "Professional food photograph of the finished dish: the completed recipe, plated and ready to eat, made from the listed ingredients. The finished dish is the dominant subject.",
  "photoQuery": "chicken mayonnaise sandwich"
}

CRITICAL RULES:
1. title MUST be a COMPLETE, DESCRIPTIVE recipe name (at least 5 characters)
2. If user specifies calorie/protein targets, your recipe MUST meet those targets
3. nutrition.calories must be a NUMBER between 50-2000
4. nutrition.protein, nutrition.carbs and nutrition.fat are ALL required, each a STRING with "g" (e.g., "15g")
5. Calculate nutrition based on ACTUAL ingredient amounts
6. mealType must be: "breakfast", "lunch", or "dinner"
7. imagePrompt MUST describe the FINISHED, PREPARED dish (plated and ready to eat), naming the exact dish from "title" and using ONLY the listed ingredients. It must make the finished dish the clear dominant subject. Never describe raw ingredients, generic salads, bowls, or unrelated preparations.
8. photoQuery MUST be a short, specific stock-photo search phrase (3-6 words) for the FINISHED dish in "title", e.g. "grilled chicken caesar salad" or "fluffy blueberry pancakes". It names the exact dish — never just a single ingredient like "chicken" and never raw ingredients. This is used to find a real photo of the dish.

RESPOND WITH ONLY THE JSON - START WITH { AND END WITH }`;

// Titles that name no dish. Short real ones, like "Lasagna" or "Pho", are fine.
const GENERIC_TITLES = new Set([
  "low", "high", "meal", "recipe", "breakfast", "lunch", "dinner",
  "breakfast recipe", "lunch recipe", "dinner recipe", "healthy recipe",
  "low calorie", "high protein"
]);

// What a reply must contain to be saved as a recipe.
const recipeSchema = z.object({
  title: z.string().min(3).refine(title => !GENERIC_TITLES.has(title.toLowerCase()), "Generic title"),
  ingredients: z.array(z.string()).min(2),
  steps: z.array(z.string()).min(2),
  mealType,
  nutrition: z.object({
    calories: z.number().min(50).max(2000),
    protein: z.string(),
    carbs: z.string(),
    fat: z.string()
  }),
  photoQuery: z.string(),
  imagePrompt: z.string()
});

const cleanText = (value) => {
  if (typeof value !== "string") return "";
  return value
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .trim();
};

// Models sometimes return objects in these lists instead of plain text.
const ingredientText = (item) => {
  if (typeof item !== "object" || item === null) return cleanText(String(item));
  const { quantity = "", unit = "", item: food = "", name = "" } = item;
  return cleanText(`${quantity} ${unit} ${food || name}`.replace(/\s+/g, " "));
};
const stepText = (step) => cleanText(step?.instruction || step?.text || step?.step || step);

const cleanList = (list, toText, minLength) =>
  Array.isArray(list) ? list.map(toText).filter(text => text.length >= minLength) : [];

// Models write amounts as 32, "32g" or "32.5 g". Store them all as "33g".
const toGrams = (value) => {
  const grams = parseFloat(value);
  return grams >= 0 ? `${Math.round(grams)}g` : null;
};

// Turn a model reply into a recipe, or throw if it isn't a complete one.
const parseRecipeReply = (text) => {
  const reply = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? text);
  const nutrition = reply.nutrition || {};

  const result = recipeSchema.safeParse({
    title: cleanText(reply.title),
    ingredients: cleanList(reply.ingredients, ingredientText, 3),
    steps: cleanList(reply.steps, stepText, 6),
    mealType: String(reply.mealType).toLowerCase(),
    nutrition: {
      calories: Math.round(parseFloat(nutrition.calories)),
      protein: toGrams(nutrition.protein),
      carbs: toGrams(nutrition.carbs),
      fat: toGrams(nutrition.fat)
    },
    photoQuery: cleanText(reply.photoQuery),
    imagePrompt: cleanText(reply.imagePrompt)
  });
  if (!result.success) {
    const { path, message } = result.error.issues[0];
    throw new Error(`Incomplete recipe: ${path.join(".")}: ${message}`);
  }
  return result.data;
};

// Error carrying the HTTP status that explains it. The message is only for the
// logs; toUserError turns it into something a user may see.
const errorWithStatus = (message, status) => Object.assign(new Error(message), { status });

const callOpenRouter = async (prompt, model) => {
  if (!OPENROUTER_API_KEY) {
    throw errorWithStatus("OPENROUTER_API_KEY is not set in environment variables", 401);
  }

  const now = Date.now();
  if (now - rateLimit.lastReset > rateLimit.resetInterval) {
    rateLimit.requests = 0;
    rateLimit.lastReset = now;
  }
  if (rateLimit.requests >= rateLimit.maxRequests) {
    throw errorWithStatus("Our own request limit was reached", 429);
  }
  rateLimit.requests++;

  try {
    const response = await fetch(`${OPENROUTER_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.APP_URL || "http://localhost:3000",
        "X-Title": "Recipe Generator"
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 2000,
        // Reasoning counts towards max_tokens and can use all of it, leaving no recipe.
        reasoning: { enabled: false }
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT) // also covers reading the reply
    });

    if (!response.ok) {
      const errText = await response.text();
      throw errorWithStatus(`OpenRouter error ${response.status}: ${errText.slice(0, 200)}`, response.status);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new Error("No content returned from OpenRouter");
    return text;
  } catch (error) {
    if (error.name === "TimeoutError") throw errorWithStatus("Request timed out", 504);
    throw error;
  }
};

// Never pass OpenRouter's own status or text on: the app treats a 401 as "logged
// out", and the raw errors include account details.
const toUserError = (error) => {
  if (error.status === 429) return new HttpError(429, "The AI is busy right now. Please wait a minute and try again.");
  if (error.status === 504) return new HttpError(504, "The AI took too long to answer. Please try again.");
  return new HttpError(502, "Couldn't create a recipe right now. Please try again.");
};

// Recent recipes by prompt, oldest first. Different people asking for the same
// thing share one, which saves quota.
const recipeCache = new Map();

const cacheRecipe = (key, recipe, userId) => {
  recipeCache.delete(key); // so that it moves to the end
  recipeCache.set(key, { recipe, timestamp: Date.now(), seenBy: new Set([userId]) });
  if (recipeCache.size > CACHE_MAX) recipeCache.delete(recipeCache.keys().next().value);
};

// Ask each model in turn until one returns a complete recipe that meets the
// targets in the prompt. Someone who repeats a prompt gets a new recipe.
const generateRecipeData = async (prompt, { userId } = {}) => {
  const key = prompt.trim().toLowerCase();
  let cached = recipeCache.get(key);
  if (cached && Date.now() - cached.timestamp > CACHE_TTL) cached = null;
  if (cached && !cached.seenBy.has(userId)) {
    cached.seenBy.add(userId);
    return cached.recipe;
  }

  const targets = parseTargets(prompt);
  let request = prompt + describeTargets(targets);
  if (cached) request += `\n\nMake a different recipe from "${cached.recipe.title}".`;

  let lastError, missedTarget;
  for (const model of new Set([OPENROUTER_MODEL, ...FALLBACK_MODELS])) {
    try {
      const recipe = parseRecipeReply(await callOpenRouter(request, model));
      const missed = findMissedTarget(recipe.nutrition, targets);
      if (missed) {
        missedTarget = missed;
        throw new Error(`Recipe isn't ${missed}`);
      }
      cacheRecipe(key, recipe, userId);
      return recipe;
    } catch (error) {
      console.warn(`Model ${model} failed:`, error.message);
      lastError = error;
      if (error.status === 401) break; // bad API key: no other model will work
    }
  }

  if (missedTarget) {
    throw new HttpError(422, `The AI couldn't make this with ${missedTarget}. Try a different target.`);
  }
  throw toUserError(lastError);
};

const getAiStatus = async () => {
  const isHealthy = await fetch(`${OPENROUTER_URL}/auth/key`, {
    headers: { "Authorization": `Bearer ${OPENROUTER_API_KEY}` },
    signal: AbortSignal.timeout(HEALTH_TIMEOUT)
  }).then(response => response.ok, () => false);

  return {
    status: isHealthy ? "healthy" : "degraded",
    api: "openrouter",
    model: OPENROUTER_MODEL,
    cacheSize: recipeCache.size,
    rateLimit: {
      requests: rateLimit.requests,
      maxRequests: rateLimit.maxRequests,
      resetIn: Math.max(0, rateLimit.resetInterval - (Date.now() - rateLimit.lastReset))
    }
  };
};

module.exports = { generateRecipeData, getAiStatus };
