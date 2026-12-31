const { GoogleGenAI } = require("@google/genai");

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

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
// The official API needs a free key from https://unsplash.com/developers. Without
// one we use the website's own search, which works on a laptop but found nothing
// from Render.
const UNSPLASH_ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY;
const UNSPLASH_SEARCH_URL = UNSPLASH_ACCESS_KEY
  ? "https://api.unsplash.com/search/photos"
  : "https://unsplash.com/napi/search/photos";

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
    const url = `${UNSPLASH_SEARCH_URL}?query=${encodeURIComponent(photoQuery)}&per_page=20&orientation=landscape`;
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        ...(UNSPLASH_ACCESS_KEY && { Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}` }),
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!response.ok) {
      console.warn(`Unsplash search error ${response.status}`);
      return [];
    }
    const data = await response.json();
    // Unsplash+ photos need a paid licence.
    const photos = (data?.results || []).filter((p) => !p.premium && !p.plus);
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
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const genAI = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;
// OpenRouter has no free image models, so this stays off unless one is configured.
const IMAGE_MODEL = process.env.IMAGE_MODEL;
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
  if (!IMAGE_MODEL || !OPENROUTER_API_KEY || !dishPrompt) return null;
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
// unavailable. It derives the DISH CLASS from the title only, so a "chicken
// sandwich" resolves as a sandwich and a "chicken caesar salad" as a salad.
// Ingredients are left out because they name other dishes: "1 tsp lemon juice"
// once gave a roast chicken the milkshake photo.
// Open every photo you add here: some earlier ones showed something else.
const STOCK_FALLBACK = [
  {
    match: /(sandwich|wrap(?!ped)|panini|burger|(?<!french )toast(?!ed)|\bsubs?\b|\bbuns?\b)/,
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
  { match: /(oatmeal|oats|porridge|granola|muesli|breakfast bowl)/, url: "https://images.unsplash.com/photo-1610406765661-57646c40da59?w=900&q=80" },
  { match: /(smoothie|juice)/, url: "https://images.unsplash.com/photo-1662130187270-a4d52c700eb6?w=900&q=80" },
  { match: /(shake\b|shakes\b|protein drink)/, url: "https://images.unsplash.com/photo-1577805947697-89e18249d767?w=900&q=80" },
  { match: /(omelet|omelette|scramble|frittata|eggs)/, url: "https://images.unsplash.com/photo-1510693206972-df098062cb71?w=900&q=80" },
  { match: /(salmon|fish|cod|tilapia|tuna)/, url: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=900&q=80" },
  { match: /(shrimp|prawn|crab|lobster|seafood)/, url: "https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=900&q=80" },
  {
    match: /(chicken|poultry)/,
    url: "https://images.unsplash.com/photo-1670398564097-0762e1b30b3a?w=900&q=80",
    alts: ["https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=900&q=80"],
  },
  { match: /(beef|steak|brisket|pork|meatball)/, url: "https://images.unsplash.com/photo-1600891964092-4316c288032e?w=900&q=80" },
  { match: /(cake|cookie|dessert|brownie|pastry|sweet)/, url: "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=900&q=80" },
];

function stockImageFallback(title, mealType = "") {
  const searchText = (title || "").toLowerCase();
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
async function resolveRecipeImage({ photoQuery, imagePrompt, title, ingredients = [], mealType = "" }) {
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
  const generated = await generateRecipeImage(imagePrompt || buildDishImagePrompt(title, ingredients, mealType));
  if (generated) return generated;
  return stockImageFallback(title, mealType);
}

module.exports = {
  resolveRecipeImage,
  // Exported for unit testing the image-resolution logic.
  buildPhotoQuery,
  fetchUnsplashPhoto,
  fetchUnsplashResults,
  pickBestUnsplashPhoto,
  buildRelevanceWeights,
  stockImageFallback,
  findDishType,
  photoMatchesDishType,
};
