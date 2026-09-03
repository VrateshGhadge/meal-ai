const Recipe = require("../models/recipe");
const MealPlan = require("../models/mealPlan");
const { GoogleGenAI } = require("@google/genai");
require("dotenv").config();

// Configuration
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "minimax/minimax-m3:free";
const CACHE_TTL = 3600000; // 1 hour
const REQUEST_TIMEOUT = 30000; // 30 seconds
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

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

// Image resolution strategy, cheapest first:
//
// 1. FREE — ask the recipe text model (already free via OpenRouter `:free`
//    models) to emit a precise `photoQuery` for the FINISHED dish, then fetch a
//    real, relevant photo from Unsplash's public search (no API key, no cost).
//    This is the default path and works for arbitrary recipes.
// 2. PAID/OPTIONAL — if the free search returns nothing, and an image-model key
//    with credits is configured (OpenRouter image model, or Google Imagen via
//    GEMINI_API_KEY), generate a true image from the finished-dish prompt.
// 3. LAST RESORT — a dish-class stock fallback (ordered structurally, never by
//    a single dominant ingredient) so the recipe always has an image.
const UNSPLASH_TIMEOUT = 8000;

// Dish-type vocabulary used to (a) build photo queries that target what stock
// photo APIs can actually return, and (b) reject obviously-wrong photos. This
// is a general classifier over the recipe title — NOT per-recipe hardcoding.
const DISH_TYPES = [
  { key: "sandwich", words: ["sandwich", "wrap", "panini", "burger", "sub", "toast", "grilled sandwich", "baguette"] },
  { key: "pizza", words: ["pizza", "flatbread"] },
  { key: "taco", words: ["taco", "burrito", "quesadilla", "enchilada", "fajita"] },
  { key: "pasta", words: ["pasta", "spaghetti", "carbonara", "fettuccine", "penne", "linguine", "lasagna", "macaroni", "noodle"] },
  { key: "curry", words: ["curry", "masala", "tikka", "korma", "vindaloo", "dal"] },
  { key: "rice", words: ["rice", "risotto", "paella", "biryani", "pilaf", "pulao"] },
  { key: "soup", words: ["soup", "broth", "chowder", "stew"] },
  { key: "noodle", words: ["noodle", "noodles", "ramen", "udon", "pho", "soba", "lo mein", "chow mein"] },
  { key: "salad", words: ["salad", "caesar", "greens"] },
  { key: "bowl", words: ["bowl", "buddha", "grain bowl"] },
  { key: "pancake", words: ["pancake", "waffle", "crepe", "french toast"] },
  { key: "oatmeal", words: ["oatmeal", "oats", "porridge", "granola", "muesli"] },
  { key: "smoothie", words: ["smoothie", "shake", "juice"] },
  { key: "eggs", words: ["omelet", "omelette", "scramble", "frittata", "fried egg", "poached egg"] },
  { key: "fish", words: ["salmon", "fish", "cod", "tilapia", "tuna"] },
  { key: "seafood", words: ["shrimp", "prawn", "crab", "lobster", "seafood"] },
  { key: "meat", words: ["steak", "beef", "brisket", "chicken", "pork", "meatball", "lamb"] },
  { key: "dessert", words: ["cake", "cookie", "dessert", "brownie", "pastry", "muffin"] },
];

function findDishType(title = "") {
  const t = title.toLowerCase();
  for (const { key, words } of DISH_TYPES) {
    if (words.some((w) => textHasDishWord(t, w))) return key;
  }
  return null;
}

// Generic filler that never helps a stock-photo search find the right dish.
// Everything else (proteins, sauces, prep styles, cuisines) is kept, so that
// different recipes produce different queries.
const FILLER_WORDS = new Set([
  "simple", "easy", "quick", "healthy", "delicious", "tasty", "yummy",
  "homemade", "classic", "perfect", "best", "fresh", "ultimate", "amazing",
  "great", "nice", "lovely", "super", "just", "very", "really", "low",
  "high", "light", "with", "and", "style", "recipe", "dish", "my",
  "the", "a", "an", "of", "for", "in", "on",
]);

// Build a photo-search query for the FINISHED dish from the recipe title.
//
// The query keeps the recipe's distinctive words (proteins, descriptors like
// "grilled"/"crispy"/"mayo", and the dish head) and drops only generic filler
// that stock search can't use. Capped at 3 words so Unsplash still returns a
// deep, dish-correct result set.
// e.g. "Paneer Mayo Grilled Sandwich" -> "Paneer Mayo Sandwich"
//      "Crispy Tofu Mayo Sandwich"    -> "Crispy Tofu Sandwich"
//      "Chicken Mayo Sandwich"        -> "Chicken Mayo Sandwich"
//      "Fluffy Blueberry Pancakes"    -> "Fluffy Blueberry Pancakes"
//      "Japanese Miso Ramen"          -> "Japanese Miso Ramen"
function buildPhotoQuery(title, ingredients = [], mealType = "") {
  const dish = (title || "")
    .trim()
    .replace(/\s*\(.*?\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  let words = dish.split(" ").filter(Boolean);
  if (words.length === 0) return "";

  const kept = words.filter((w) => !FILLER_WORDS.has(w.toLowerCase()));
  if (kept.length > 0) words = kept;

  // Keep the leading distinctive modifiers plus the dish head (last word).
  // Middle words contribute the least for stock search, so they are the ones
  // dropped — "Paneer Mayo Grilled Sandwich" keeps "Paneer Mayo Sandwich"
  // (NOT the generic "Grilled Sandwich" that every sandwich would share).
  if (words.length > 3) words = [words[0], words[1], words[words.length - 1]];
  return words.join(" ").slice(0, 60);
}

// Stable string hash (djb2). The previous char-sum hash collided constantly
// (e.g. "Japanese Miso Ramen" and "Blueberry Pancakes" both hashed to 1778),
// which pushed different recipes onto the same candidate index.
function hashString(str = "") {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

// Match a dish-vocabulary word against free text on token boundaries, so a
// short word like "sub" can't match inside unrelated words, while plurals
// ("sandwich"/"sandwiches") still match.
function textHasDishWord(text = "", word = "") {
  const t = text.toLowerCase();
  const w = word.toLowerCase();
  if (!w) return false;
  if (w.includes(" ")) return t.includes(w);
  const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b(?:${escaped}|${escaped}s|${escaped}es)\\b`).test(t);
}

// Single-word dish vocabulary (deduped so plural variants don't double-count),
// used to penalize candidates described as a dish the recipe never mentions
// (e.g. a "curry" description for a biryani recipe). Phrases are covered by
// the single word inside them ("french toast" via "toast").
const DISH_VOCAB_SINGLES = (() => {
  const kept = [];
  for (const entry of DISH_TYPES) {
    for (const w of entry.words) {
      const lw = w.toLowerCase();
      if (lw.includes(" ")) continue;
      if (kept.some((s) => textHasDishWord(lw, s))) continue;
      kept.push(lw);
    }
  }
  return kept;
})();

// Whether a photo description is plausibly the same dish type as the recipe.
function photoMatchesDishType(photoDescription, recipeTitle) {
  const dishType = findDishType(recipeTitle);
  if (!dishType) return true; // unknown type: don't over-filter
  const desc = (photoDescription || "").toLowerCase();
  const entry = DISH_TYPES.find((d) => d.key === dishType);
  if (!entry) return true;
  return entry.words.some((w) => textHasDishWord(desc, w));
}

// IDF rarity weight: a word appearing in few candidate descriptions is far
// more discriminative ("biryani") than one appearing in nearly all of them
// ("chicken", "rice"). N is the pool size, df the match count within it.
function idfWeight(poolSize, docFreq) {
  return 1 + Math.log(poolSize / (1 + docFreq));
}

// Build relevance weights for one candidate pool. Rewards: the recipe's
// distinctive words (title + query, minus filler), weighted by rarity.
// Penalties: dish-vocabulary words the recipe never mentions but the photo
// description contains — evidence of the wrong dish ("curry" in the
// description of a biryani recipe). Fully general: no recipe is named here.
function buildRelevanceWeights(photos, recipeTitle, queryText) {
  const texts = photos.map((p) =>
    `${p.alt_description || ""} ${p.description || ""}`.toLowerCase(),
  );
  const recipeText = `${recipeTitle || ""} ${queryText || ""}`.toLowerCase();
  const recipeWords = new Set(
    recipeText
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2 && !FILLER_WORDS.has(w)),
  );
  const terms = new Set([...recipeWords, ...DISH_VOCAB_SINGLES]);
  const docFreq = new Map();
  for (const t of terms) {
    let count = 0;
    for (const tx of texts) {
      if (textHasDishWord(tx, t)) count += 1;
    }
    docFreq.set(t, count);
  }
  const rewards = new Map();
  for (const w of recipeWords) rewards.set(w, idfWeight(texts.length, docFreq.get(w) || 0));
  const penalties = new Map();
  for (const v of DISH_VOCAB_SINGLES) {
    if (textHasDishWord(recipeText, v)) continue; // mentioned by the recipe: not foreign
    penalties.set(v, idfWeight(texts.length, docFreq.get(v) || 0));
  }
  return { rewards, penalties };
}

function scorePhotoCandidate(photo, weights) {
  const text = `${photo.alt_description || ""} ${photo.description || ""}`.toLowerCase();
  let score = 0;
  for (const [w, wt] of weights.rewards) {
    if (textHasDishWord(text, w)) score += wt;
  }
  for (const [w, wt] of weights.penalties) {
    if (textHasDishWord(text, w)) score -= wt;
  }
  return score;
}

// Pick the semantically most relevant photo for the recipe: dish-type guard
// first (never a salad for a sandwich), then IDF-weighted relevance ranking
// (rare dish words outvote generic ones; foreign dish words demote), with a
// stable title+id hash tiebreak so the same recipe always resolves the same
// way while different recipes spread across photos.
function pickBestUnsplashPhoto(photos, recipeTitle = "", queryText = "") {
  if (!photos || photos.length === 0) return null;
  const matching = photos.filter((p) =>
    photoMatchesDishType(p.alt_description || p.description, recipeTitle),
  );
  const pool = matching.length > 0 ? matching : photos;
  const weights = buildRelevanceWeights(pool, recipeTitle, queryText);
  const scored = pool.map((p) => ({ p, score: scorePhotoCandidate(p, weights) }));
  const best = Math.max(...scored.map((s) => s.score));
  const top = scored.filter((s) => s.score === best).map((s) => s.p);
  top.sort((a, b) => hashString(`${recipeTitle}|${a.id}`) - hashString(`${recipeTitle}|${b.id}`));
  return top[0] || null;
}

// Normalize an Unsplash result to a clean CDN URL. The photo `id` is NOT the
// CDN filename, so the real path must come from the result's urls.
function unsplashPhotoUrl(photo) {
  if (!photo) return null;
  const base = photo?.urls?.regular || photo?.urls?.raw || "";
  const cdnMatch = base.match(/^(https:\/\/[^/]+\.unsplash\.com\/[^?]+)/);
  if (!cdnMatch) return null;
  return `${cdnMatch[1]}?w=900&q=80&auto=format&fit=crop`;
}

async function fetchUnsplashResults(photoQuery) {
  if (!photoQuery) return [];
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UNSPLASH_TIMEOUT);
  try {
    const url = `https://unsplash.com/napi/search/photos?query=${encodeURIComponent(photoQuery)}&per_page=6&orientation=landscape`;
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!response.ok) {
      console.warn(`Unsplash search error ${response.status}`);
      return [];
    }
    const data = await response.json();
    const photos = data?.results || [];
    if (photos.length === 0) {
      console.warn(`Unsplash search returned no photos for: ${photoQuery}`);
    }
    return photos;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") {
      console.warn("Unsplash search timed out");
    } else {
      console.warn("Unsplash search failed:", err?.message || err);
    }
    return [];
  }
}

async function fetchUnsplashPhoto(photoQuery, recipeTitle = "") {
  // Fetch a few candidates so there is room to reject obviously-wrong photos.
  const photos = await fetchUnsplashResults(photoQuery);
  if (photos.length === 0) return null;
  return unsplashPhotoUrl(pickBestUnsplashPhoto(photos, recipeTitle, photoQuery));
}

// --- Paid / optional AI image generation (only used if a funded key exists) ---
const genAI = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;
const IMAGE_MODEL = process.env.IMAGE_MODEL || "google/gemini-2.5-flash-image";
const IMAGE_TIMEOUT = 45000; // Image models can take longer than text models.

function buildDishImagePrompt(title, ingredients = [], mealType = "") {
  const dish = (title || "").trim();
  const list = (ingredients || [])
    .map((i) => String(i).trim())
    .filter(Boolean)
    .slice(0, 12);

  const ingredientPhrase =
    list.length > 0 ? ` made with ${list.join(", ")}` : "";

  return (
    `Professional food photograph of the finished dish: ${dish}${ingredientPhrase}. ` +
    `The dish must be fully prepared, plated and ready to eat, clearly showing the ${dish || "finished dish"} ` +
    `as the dominant, centered subject. ` +
    `Do not reinterpret the dish as something else: never show a salad, grain bowl, or whole roasted protein ` +
    `unless the dish name itself is that dish. ` +
    `Never show raw ingredients or an unordered pile. ` +
    `Use only the listed ingredients; do not add unrelated foods or garnishes. ` +
    `Natural light, appetizing, shallow depth of field, food-editorial style.`
  );
}

async function generateRecipeImageViaOpenRouter(dishPrompt) {
  if (!OPENROUTER_API_KEY || !dishPrompt) return null;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), IMAGE_TIMEOUT);
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.APP_URL || "http://localhost:3000",
        "X-Title": "Recipe Image Generator",
      },
      body: JSON.stringify({
        model: IMAGE_MODEL,
        messages: [{ role: "user", content: dishPrompt }],
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text();
      console.warn(`OpenRouter image generation error ${response.status}: ${errText.slice(0, 200)}`);
      return null;
    }

    const data = await response.json();
    const image = data?.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    if (!image) {
      console.warn("OpenRouter image generation returned no image URL");
      return null;
    }
    // OpenRouter returns a base64 data URI directly; pass it through so the
    // recipe stores one self-contained URL string.
    return image;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") {
      console.warn("Image generation timed out");
    } else {
      console.warn("Image generation via OpenRouter failed:", err?.message || err);
    }
    return null;
  }
}

async function generateRecipeImageViaImagen(dishPrompt) {
  if (!genAI || !dishPrompt) return null;
  try {
    const response = await genAI.models.generateImages({
      model: "imagen-4.0-generate-001",
      prompt: dishPrompt,
      config: {
        numberOfImages: 1,
        aspectRatio: "4:3",
        includeRaiReason: false,
      },
    });
    const bytes = response?.generatedImages?.[0]?.image?.imageBytes;
    if (!bytes) {
      console.warn("Imagen returned no image bytes");
      return null;
    }
    return `data:image/png;base64,${bytes}`;
  } catch (err) {
    console.warn("Image generation via Imagen failed:", err?.message || err);
    return null;
  }
}

async function generateRecipeImage(dishPrompt) {
  const viaOpenRouter = await generateRecipeImageViaOpenRouter(dishPrompt);
  if (viaOpenRouter) return viaOpenRouter;
  return generateRecipeImageViaImagen(dishPrompt);
}

// Last-resort fallback ONLY when both free photo search and AI generation are
// unavailable. Unlike the old keyword map, this never keys off a single
// dominant ingredient (chicken → roasted chicken) — it derives the DISH CLASS
// from the whole title + ingredient list, so a "chicken sandwich" resolves as a
// sandwich and a "chicken caesar salad" as a salad.
const STOCK_FALLBACK = [
  {
    match: /(sandwich|wrap|panini|burger|toast|\bsubs?\b|bun)/,
    url: "https://images.unsplash.com/photo-1553909489-cd47e0907980?w=900&q=80",
    alts: [
      "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=900&q=80",
      "https://images.unsplash.com/photo-1509722747041-616f39b57569?w=900&q=80",
    ],
  },
  { match: /(pizza|flatbread)/, url: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=900&q=80" },
  { match: /(taco|burrito|fajita|enchilada|quesadilla)/, url: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=900&q=80" },
  { match: /(pasta|spaghetti|carbonara|fettuccine|penne|linguine|lasagna|macaroni)/, url: "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=900&q=80" },
  {
    match: /(noodle|ramen|udon|pho|lo mein|chow mein)/,
    url: "https://images.unsplash.com/photo-1623341214825-9f4f963727da?w=900&q=80",
    alts: ["https://images.unsplash.com/photo-1638866281450-3933540af86a?w=900&q=80"],
  },
  { match: /(curry|masala|tikka|korma|vindaloo|dal|stew)/, url: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=900&q=80" },
  { match: /(rice|risotto|paella|biryani|pilaf)/, url: "https://images.unsplash.com/photo-1516684732162-798a0062be99?w=900&q=80" },
  { match: /(soup|broth|chowder|minestrone)/, url: "https://images.unsplash.com/photo-1547592166-23ac45744acd?w=900&q=80" },
  { match: /(salad|greens|lettuce|kale|caesar)/, url: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=900&q=80" },
  { match: /(bowl|buddha|quinoa|grain)/, url: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=900&q=80" },
  {
    match: /(pancake|waffle|crepe|french toast)/,
    url: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=900&q=80",
    alts: ["https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=900&q=80"],
  },
  { match: /(oatmeal|oats|porridge|granola|muesli|breakfast bowl)/, url: "https://images.unsplash.com/photo-1517673132405-a56a62b18caf?w=900&q=80" },
  { match: /(smoothie|shake|juice|protein drink)/, url: "https://images.unsplash.com/photo-1577805947697-89e18249d767?w=900&q=80" },
  { match: /(omelet|omelette|scramble|frittata|eggs)/, url: "https://images.unsplash.com/photo-1510693206972-df098062cb71?w=900&q=80" },
  { match: /(salmon|fish|cod|tilapia|tuna)/, url: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=900&q=80" },
  { match: /(shrimp|prawn|crab|lobster|seafood)/, url: "https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=900&q=80" },
  { match: /(chicken|poultry)/, url: "https://images.unsplash.com/photo-1604152135912-04a022e23696?w=900&q=80" },
  { match: /(beef|steak|brisket|pork|meatball)/, url: "https://images.unsplash.com/photo-1600891964092-4316c288032e?w=900&q=80" },
  { match: /(cake|cookie|dessert|brownie|pastry|sweet)/, url: "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=900&q=80" },
];

function stockImageFallback(title, ingredients = [], mealType = "") {
  const searchText = `${title || ""} ${(ingredients || []).join(" ")}`.toLowerCase();
  // Ordered by dish class (structural), NOT by protein — this is what keeps
  // "chicken sandwich" on a sandwich photo instead of a chicken photo.
  // Classes with several verified photos rotate by recipe hash so different
  // recipes of the same dish class don't all share one fixed image.
  for (const entry of STOCK_FALLBACK) {
    if (entry.match.test(searchText)) {
      const urls = entry.alts ? [entry.url, ...entry.alts] : [entry.url];
      if (urls.length === 1) return urls[0];
      return urls[hashString(searchText) % urls.length];
    }
  }
  const byMeal = {
    breakfast: "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=900&q=80",
    lunch: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=900&q=80",
    dinner: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=900&q=80",
  };
  return byMeal[mealType] || byMeal.lunch;
}

// Resolve the final image URL for a recipe, cheapest-first:
// free Unsplash search → paid AI generation (if a funded key exists) → stock.
// The free search fetches the model's recipe-specific photoQuery and the
// title-derived query in parallel, merges the candidates, and picks the
// semantically most relevant photo across the combined pool — so one
// weak query can never lock in a mediocre photo while a better candidate
// from the other query goes unseen.
async function resolveRecipeImage({ photoQuery, dishPrompt, title, ingredients = [], mealType = "" }) {
  const titleQuery = buildPhotoQuery(title, ingredients, mealType);
  const queries = [...new Set([photoQuery, titleQuery].filter((q) => q && q.trim().length >= 3))];
  const settled = await Promise.all(queries.map((q) => fetchUnsplashResults(q)));
  const seen = new Set();
  const merged = [];
  for (const list of settled) {
    for (const p of list || []) {
      if (p && p.id && !seen.has(p.id)) {
        seen.add(p.id);
        merged.push(p);
      }
    }
  }
  if (merged.length > 0) {
    const free = unsplashPhotoUrl(pickBestUnsplashPhoto(merged, title, queries.join(" ")));
    if (free) return free;
  }
  const generated = dishPrompt ? await generateRecipeImage(dishPrompt) : null;
  if (generated) return generated;
  return stockImageFallback(title, ingredients, mealType);
}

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
  },
  "imagePrompt": "Professional food photograph of the finished dish: the completed recipe, plated and ready to eat, made from the listed ingredients. The finished dish is the dominant subject.",
  "photoQuery": "chicken mayonnaise sandwich"
}

CRITICAL RULES:
1. title MUST be a COMPLETE, DESCRIPTIVE recipe name (at least 5 characters)
2. If user specifies calorie/protein targets, your recipe MUST meet those targets
3. nutrition.calories must be a NUMBER between 50-2000
4. nutrition.protein must be a STRING with "g" (e.g., "15g")
5. Calculate nutrition based on ACTUAL ingredient amounts
6. mealType must be: "breakfast", "lunch", or "dinner"
7. imagePrompt MUST describe the FINISHED, PREPARED dish (plated and ready to eat), naming the exact dish from "title" and using ONLY the listed ingredients. It must make the finished dish the clear dominant subject. Never describe raw ingredients, generic salads, bowls, or unrelated preparations.
8. photoQuery MUST be a short, specific stock-photo search phrase (3-6 words) for the FINISHED dish in "title", e.g. "grilled chicken caesar salad" or "fluffy blueberry pancakes". It names the exact dish — never just a single ingredient like "chicken" and never raw ingredients. This is used to find a real photo of the dish.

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

    // Prefer the model's structured finished-dish description when present,
    // otherwise build one from the FINAL title + ingredients. Either way the
    // prompt describes the prepared dish, so neither the photo search nor the
    // image model is ever pointed at raw ingredients or the original request.
    const modelPhotoQuery =
      typeof recipeData.photoQuery === "string" && recipeData.photoQuery.trim().length >= 3
        ? recipeData.photoQuery.trim()
        : null;
    const photoQuery =
      modelPhotoQuery ||
      buildPhotoQuery(normalizedRecipe.title, cleanedIngredients, normalizedRecipe.mealType);

    const modelImagePrompt =
      typeof recipeData.imagePrompt === "string" && recipeData.imagePrompt.trim().length > 10
        ? recipeData.imagePrompt.trim()
        : null;
    const dishPrompt =
      modelImagePrompt ||
      buildDishImagePrompt(normalizedRecipe.title, cleanedIngredients, normalizedRecipe.mealType);

    const today = new Date().toISOString().split('T')[0];
    const imageUrl = await resolveRecipeImage({
      photoQuery,
      dishPrompt,
      title: normalizedRecipe.title,
      ingredients: cleanedIngredients,
      mealType: normalizedRecipe.mealType,
    });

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
  clearCache,
  // Exported for unit testing the image-resolution logic.
  buildPhotoQuery,
  fetchUnsplashPhoto,
  fetchUnsplashResults,
  pickBestUnsplashPhoto,
  buildRelevanceWeights,
  resolveRecipeImage,
  stockImageFallback,
  findDishType,
  photoMatchesDishType,
};
