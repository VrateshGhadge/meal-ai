export const MealCard = ({ meal }) => {
  // Safe check for recipe data
  const recipe = meal.recipeId || {};

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex gap-4 items-center hover:shadow-md transition-shadow group">
      
      {/*Image Thumbnail */}
      <div className="h-20 w-20 shrink-0 rounded-xl overflow-hidden bg-gray-200">
        <img 
          src={recipe.imageUrl} 
          alt={recipe.title} 
          className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
      </div>

      {/*Content */}
      <div className="flex-1 min-w-0">
        <h4 className="font-bold text-slate-900 truncate">{recipe.title || "Unknown Meal"}</h4>
        
        {/* Calories & Protein Badges */}
        <div className="flex gap-3 mt-1.5 text-xs font-medium text-slate-500">
          <span className="flex items-center gap-1 bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full">
            🔥 {recipe.nutrition?.calories || 0} kcal
          </span>
          <span className="flex items-center gap-1 bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">
            💪 {recipe.nutrition?.protein || "0g"}
          </span>
        </div>
      </div>

      {/*Action Button (Delete/Edit) */}
      <button className="text-slate-300 hover:text-red-500 transition-colors p-2">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
      </button>
    </div>
  );
};