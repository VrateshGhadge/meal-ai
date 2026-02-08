const normalize = (ingredient) => {
  return ingredient
    .toLowerCase()
    .trim()
    .replace(/s$/, ''); 
};

const matchRecipes = (userIngredients, recipes) => {
  const normalizedUser = userIngredients.map(normalize);

  return recipes.map((recipe) => {
    const normalizedRecipe = recipe.ingredients.map(normalize);

    const matched = normalizedRecipe.filter(i =>
      normalizedUser.includes(i)
    );

    return {
      recipe,
      matchCount: matched.length,
      matchScore: matched.length / normalizedRecipe.length,
    };
  }).filter(r => r.matchCount > 0)
    .sort((a, b) => b.matchScore - a.matchScore);
};

module.exports = { matchRecipes };
