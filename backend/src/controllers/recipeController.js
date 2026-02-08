const Recipe = require('../models/recipe')
const { matchRecipes } = require('../utils/ingredientMatcher')

async function searchRecipe(req, res){
    try{
        const ingredients  = req.body.ingredients

        if(!ingredients || ingredients.length === 0){
            return res.status(400).json({
                msg: 'Ingredients required',
            });
        };

        const recipes = await Recipe.find();
        const results = matchRecipes(ingredients, recipes)

        res.json({
            success: true,
            count: results.length,
            data: results
        })
    }catch(err){
        return res.status(500).json({
            msg: "Server error"
        })
    }
}


async function getAllRecipes(req, res) {
    try {
        const userId = req.user.id || req.user._id;

        // Fetch recipes that are either:
        // 1. Owned by the user
        // 2. OR marked as Public (System/AI generated)
        const recipes = await Recipe.find({
            $or: [
                { user: userId },
                { isPublic: true }
            ]
        }).sort({ createdAt: -1 }); // Newest first

        res.status(200).json({
            success: true,
            data: recipes
        });

    } catch (error) {
        console.error("Fetch Recipes Error:", error);
        res.status(500).json({ success: false, message: "Server Error" });
    }
};



async function deleteRecipe(req, res) {
  try {
    const userId = req.user.id || req.user._id;
    const { recipeId } = req.params;
    
    // Find recipe and verify ownership
    const recipe = await Recipe.findById(recipeId);
    
    if (!recipe) {
      return res.status(404).json({ 
        success: false, 
        msg: "Recipe not found" 
      });
    }
    
    // Check if user owns this recipe
    if (recipe.user.toString() !== userId.toString()) {
      return res.status(403).json({ 
        success: false, 
        msg: "You can only delete your own recipes" 
      });
    }
    
    await Recipe.findByIdAndDelete(recipeId);
    
    res.json({ 
      success: true, 
      msg: "Recipe deleted successfully" 
    });
    
  } catch (err) {
    console.error("Delete Recipe Error:", err);
    res.status(500).json({ 
      success: false, 
      msg: "Server Error" 
    });
  }
}

module.exports = {
  getAllRecipes,
  searchRecipe,
  deleteRecipe  
};