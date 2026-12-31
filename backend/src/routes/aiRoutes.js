// const express = require("express");
// const router = express.Router();
// const { generateRecipe, toggleRecipeVisibility } = require("../controllers/aiController");
// const authMiddleware = require('../middleware/authMiddleware');

// // Generate recipe and add to meal plan
// router.post("/generate-recipe", authMiddleware, generateRecipe);

// // Toggle recipe public/private
// router.patch("/recipes/:recipeId/visibility", authMiddleware, toggleRecipeVisibility);

// module.exports = router;

// const express = require("express");
// const router = express.Router();
// const { 
//   generateRecipe, 
//   toggleRecipeVisibility,
//   healthCheck,
//   clearCache 
// } = require("../controllers/aiController");
// const authMiddleware = require('../middleware/authMiddleware');

// // Generate recipe and add to meal plan
// router.post("/generate-recipe", authMiddleware, generateRecipe);

// // Toggle recipe public/private
// router.patch("/recipes/:recipeId/visibility", authMiddleware, toggleRecipeVisibility);

// // Health check endpoint (public - no auth required)
// router.get("/health", healthCheck);

// // Clear cache endpoint (admin only - add admin middleware if you have one)
// router.delete("/cache", authMiddleware, clearCache);

// module.exports = router;


const express = require("express");
const router = express.Router();
const { 
  generateRecipe, 
  toggleRecipeVisibility,
  healthCheck
} = require("../controllers/aiController");
const authMiddleware = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { recipeLimiter } = require('../middleware/rateLimiters');
const { generateBody, recipeParams, visibilityBody } = require('../validation/recipeValidator');

// IMPORTANT: Public routes first (no auth)
// Health check endpoint (public)
router.get("/health", healthCheck);

// Protected routes (auth required)
router.post("/generate-recipe", authMiddleware, validate({ body: generateBody }), recipeLimiter, generateRecipe);
router.patch("/recipes/:recipeId/visibility", authMiddleware, validate({ params: recipeParams, body: visibilityBody }), toggleRecipeVisibility);

// Debug route to test router is working
router.get("/test", (req, res) => {
    res.json({ 
        success: true, 
        message: "AI router is working!",
        timestamp: new Date().toISOString()
    });
});

module.exports = router;