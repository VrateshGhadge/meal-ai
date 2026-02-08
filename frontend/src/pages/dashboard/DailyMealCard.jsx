// Receive onView and onDelete as props
export const DailyMealCard = ({ meal, onView, onDelete }) => {
  const recipe = meal.recipeId || {};
  
  return (
    <div className="group relative bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col h-full">
      
      {/* Image Area */}
      <div className="h-40 w-full overflow-hidden relative bg-gray-100">
        <img 
          src={recipe.imageUrl || "https://placehold.co/600x400?text=No+Image"} 
          alt={recipe.title} 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />
        <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-slate-700 shadow-sm">
           {meal.mealType.charAt(0).toUpperCase() + meal.mealType.slice(1)}
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <h3 className="font-bold text-lg text-slate-900 leading-snug mb-2 line-clamp-2">
          {recipe.title || "Unknown Recipe"}
        </h3>
        
        <div className="flex gap-3 mt-auto mb-5 text-xs font-semibold">
           <span className="bg-orange-50 text-orange-600 px-2.5 py-1 rounded-lg flex items-center gap-1">
             🔥 {recipe.nutrition?.calories || 0} kcal
           </span>
           <span className="bg-blue-50 text-blue-600 px-2.5 py-1 rounded-lg flex items-center gap-1">
             💪 {recipe.nutrition?.protein || "0g"} protein
           </span>
        </div>

        {/*ACTION BUTTONS */}
        <div className="grid grid-cols-4 gap-3 mt-auto">
            {/* 1. Make This! -> Opens Modal */}
            <button 
                onClick={() => onView && onView(meal)}
                className="col-span-3 bg-slate-900 text-white py-2.5 rounded-xl text-sm font-bold hover:bg-slate-800 transition-colors shadow-lg shadow-slate-200"
            >
                👨‍🍳 Make This!
            </button>
            
            {/* 2. Delete Button -> Removes Meal */}
            <button 
                onClick={() => {
                    // The 'TodayPage' parent will show the "Success" Toast!
                    onDelete && onDelete(meal._id);
                }}
                className="col-span-1 bg-red-50 text-red-500 rounded-xl flex items-center justify-center hover:bg-red-100 transition-colors"
                title="Remove Meal"
            >
                {/* Trash Icon */}
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            </button>
        </div>
      </div>
    </div>
  );
};