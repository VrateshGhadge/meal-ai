import { useEffect, useState } from "react";
import { getAllRecipes, getTodayMeals, updateMeal, createTodayPlan, deleteMealFromPlan } from "../../api/mealsApi"; 
import apiClient from "../../api/client";
import { Toast } from "../../components/Toast";
import { ConfirmModal } from "../../components/ConfirmModal";

const LibraryPage = () => {
  const [recipes, setRecipes] = useState([]);
  const [selectedRecipe, setSelectedRecipe] = useState(null); 
  const [mealType, setMealType] = useState("lunch");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    const loadRecipes = async () => {
      try {
        const res = await getAllRecipes();
        setRecipes(res.data || []);
      } catch (err) {
        console.error(err);
      }
    };
    loadRecipes();
  }, []);

  // Delete recipe AND remove from meal plan
  const handleDeleteRecipe = async () => {
    if (!confirmDelete) return;
    
    try {
      // 1. First, check if recipe is in today's meal plan and remove it
      try {
        const todaysMeals = await getTodayMeals();
        const mealPlanId = todaysMeals?.data?._id;
        
        if (mealPlanId && todaysMeals?.data?.meals) {
          // Find all meals using this recipe
          const mealsToDelete = todaysMeals.data.meals.filter(meal => 
            meal.recipeId?._id === confirmDelete._id || meal.recipeId === confirmDelete._id
          );
          
          // Delete each meal from the plan
          for (const meal of mealsToDelete) {
            await deleteMealFromPlan(mealPlanId, meal._id);
          }
          
          if (mealsToDelete.length > 0) {
            console.log(`Removed ${mealsToDelete.length} meal(s) from today's plan`);
          }
        }
      } catch (mealPlanError) {
        console.log("No meal plan to update:", mealPlanError);
        // Continue with deletion even if meal plan update fails
      }
      
      // 2. Delete the recipe itself
      await apiClient.delete(`/recipes/${confirmDelete._id}`);
      
      // 3. Remove from local state
      setRecipes(recipes.filter(r => r._id !== confirmDelete._id));
      
      setToast({ 
        message: "Recipe deleted successfully ✅", 
        type: "success" 
      });
    } catch (err) {
      console.error(err);
      setToast({ 
        message: "Failed to delete recipe ❌", 
        type: "error" 
      });
    }
  };

  const handleAddToMenu = async () => {
    if (!selectedRecipe) return;
    setLoading(true);

    try {
      let response = await getTodayMeals();
      let planId = response?.data?._id || response?._id || response?.data?.data?._id;

      if (!planId) {
        try {
            const newPlanResponse = await createTodayPlan();
            planId = newPlanResponse?.data?._id || newPlanResponse?._id;
        } catch (createError) {
            const retryResponse = await getTodayMeals();
            planId = retryResponse?.data?._id || retryResponse?._id;
        }
      }

      if (!planId) {
          setToast({ message: "Could not find daily plan. Check Dashboard.", type: "error" });
          setLoading(false);
          return;
      }

      await updateMeal({
        mealPlanId: planId,
        date: new Date().toISOString().split('T')[0],
        mealType: mealType.toLowerCase(),
        recipeId: selectedRecipe._id
      });

      setToast({ 
          message: `Success! Added ${selectedRecipe.title} to ${mealType}`, 
          type: "success" 
      });
      
      setSelectedRecipe(null); 
    } catch (err) {
      console.error(err);
      setToast({ message: "Failed to add meal. See console.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pb-20 relative">
      
      {/* HEADER SECTION */}
      <div className="max-w-7xl mx-auto px-6 pt-12 pb-10">
        <div className="flex flex-col md:flex-row justify-between items-end gap-4">
          <div>
            <span className="text-indigo-500 font-bold tracking-widest text-xs uppercase mb-2 block">Inspiration</span>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight text-slate-900">
              Recipe <span className="text-transparent bg-clip-text bg-linear-to-r from-indigo-600 to-violet-600">Library</span>
            </h1>
            <p className="mt-3 text-slate-500 text-lg max-w-lg">
              Browse our curated collection of healthy, delicious meals to add to your daily plan.
            </p>
          </div>
          
          <div className="flex gap-3">
             <div className="bg-white px-5 py-2 rounded-full shadow-sm border border-slate-200 text-sm font-semibold text-slate-600">
               🥗 {recipes.length} Recipes
             </div>
             <div className="bg-white px-5 py-2 rounded-full shadow-sm border border-slate-200 text-sm font-semibold text-slate-600">
               👨‍🍳 Chef Approved
             </div>
          </div>
        </div>
      </div>

      {/* GRID SECTION */}
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {recipes.map((recipe) => (
            <div 
              key={recipe._id} 
              className="group bg-white rounded-3xl p-3 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border border-slate-100 flex flex-col relative"
            >
              {/* AI BADGE */}
              {recipe.isAiGenerated && (
                <div className="absolute top-6 right-6 z-10 bg-linear-to-r from-purple-600 to-indigo-600 text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg">
                  🪄 AI Generated
                </div>
              )}

              {/* DELETE BUTTON - Only for AI recipes */}
              {recipe.isAiGenerated && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmDelete(recipe);
                  }}
                  className="absolute top-6 left-6 z-10 bg-red-500 hover:bg-red-600 text-white p-2 rounded-full shadow-lg transition-all active:scale-95"
                  title="Delete AI Recipe"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}

              {/* Image Card */}
              <div 
                onClick={() => setSelectedRecipe(recipe)}
                className="h-64 rounded-2xl overflow-hidden relative bg-slate-100 cursor-pointer"
              >
                 <img 
                    src={recipe.imageUrl || "https://placehold.co/600x400?text=No+Image"} 
                    alt={recipe.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
                 />
                 <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent opacity-60"></div>
                 
                 <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end text-white">
                    <span className="bg-white/20 backdrop-blur-md border border-white/20 px-3 py-1 rounded-full text-xs font-bold">
                      {recipe.mealType || "Meal"}
                    </span>
                 </div>
              </div>
              
              {/* Content */}
              <div 
                onClick={() => setSelectedRecipe(recipe)}
                className="p-4 flex-1 flex flex-col cursor-pointer"
              >
                <h3 className="text-xl font-bold text-slate-800 mb-2 leading-tight group-hover:text-indigo-600 transition-colors">
                  {recipe.title}
                </h3>
                
                {/* Nutrition Pills */}
                <div className="flex gap-2 mb-6">
                  <span className="px-2 py-1 rounded-md bg-orange-50 text-orange-600 text-xs font-bold flex items-center gap-1">
                    🔥 {recipe.nutrition?.calories || 400} kcal
                  </span>
                  <span className="px-2 py-1 rounded-md bg-emerald-50 text-emerald-600 text-xs font-bold flex items-center gap-1">
                    💪 {recipe.nutrition?.protein || '20g'}
                  </span>
                </div>

                <button className="mt-auto w-full py-3 rounded-xl bg-slate-50 text-slate-600 font-bold text-sm group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
                  View Details & Add
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RECIPE DETAIL MODAL */}
      {selectedRecipe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-5xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row animate-in zoom-in-95 duration-200">
            
            {/* Left Side: Hero Image */}
            <div className="w-full md:w-1/2 relative h-64 md:h-auto bg-slate-100 shrink-0">
               <img 
                 src={selectedRecipe.imageUrl || "https://placehold.co/600x800"} 
                 className="w-full h-full object-cover" 
                 alt={selectedRecipe.title}
               />
               <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent md:hidden"></div>
               
               <div className="absolute bottom-6 left-6 md:hidden">
                  <h2 className="text-3xl font-black text-white leading-tight">{selectedRecipe.title}</h2>
               </div>

               <button 
                 onClick={() => setSelectedRecipe(null)}
                 className="absolute top-6 left-6 bg-white/90 hover:bg-white text-slate-800 p-3 rounded-full shadow-lg backdrop-blur transition-all active:scale-95"
               >
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                 </svg>
               </button>
            </div>

            {/* Right Side: Details */}
            <div className="w-full md:w-1/2 flex flex-col bg-white relative overflow-hidden">
               <div className="hidden md:block p-8 pb-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-500 mb-2 block">
                    {selectedRecipe.mealType}
                  </span>
                  <h2 className="text-3xl font-black text-slate-900 leading-tight mb-4">
                    {selectedRecipe.title}
                  </h2>
                  <div className="flex gap-3">
                     <span className="bg-orange-50 text-orange-600 px-4 py-2 rounded-xl text-sm font-bold">
                       🔥 {selectedRecipe.nutrition?.calories || 400} kcal
                     </span>
                     <span className="bg-emerald-50 text-emerald-600 px-4 py-2 rounded-xl text-sm font-bold">
                       💪 {selectedRecipe.nutrition?.protein || '20g'}
                     </span>
                  </div>
               </div>

               <div className="flex-1 overflow-y-auto p-6 md:p-8 md:pt-4 space-y-6">
                  <div>
                     <h3 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
                       🥦 Ingredients
                       <span className="bg-slate-100 text-slate-600 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full">
                         {selectedRecipe.ingredients?.length || 0} Items
                       </span>
                     </h3>
                     <ul className="space-y-2">
                       {(selectedRecipe.ingredients || []).map((item, idx) => (
                         <li key={idx} className="flex items-start gap-3 p-2.5 rounded-lg bg-slate-50 border border-slate-100/50">
                           <div className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0 mt-1.5"></div>
                           <span className="text-slate-700 text-sm leading-relaxed">{item}</span>
                         </li>
                       ))}
                     </ul>
                  </div>

                  <hr className="border-slate-100" />

                  <div>
                     <h3 className="text-lg font-bold text-slate-800 mb-3">👨‍🍳 Instructions</h3>
                     <div className="space-y-4">
                       {(selectedRecipe.steps || []).map((step, idx) => (
                         <div key={idx} className="flex gap-3 group">
                           <div className="shrink-0 w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                             {idx + 1}
                           </div>
                           <p className="text-slate-600 leading-relaxed text-sm mt-0.5">
                             {step}
                           </p>
                         </div>
                       ))}
                     </div>
                  </div>
               </div>

               <div className="p-6 border-t border-slate-100 bg-slate-50/50 shrink-0 space-y-3">
                  <div>
                     <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                       Select Meal Slot
                     </label>
                     <select 
                       value={mealType}
                       onChange={(e) => setMealType(e.target.value)}
                       className="w-full px-4 py-3 rounded-xl bg-white border border-slate-200 font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                     >
                       <option value="breakfast">Breakfast</option>
                       <option value="lunch">Lunch</option>
                       <option value="dinner">Dinner</option>
                     </select>
                  </div>

                  <button 
                    onClick={handleAddToMenu}
                    disabled={loading}
                    className="w-full bg-indigo-600 text-white font-bold py-3.5 rounded-xl hover:bg-indigo-700 transition-all shadow-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? '...' : '+ Add to Menu'}
                  </button>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL */}
      <ConfirmModal
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDeleteRecipe}
        title="Delete Recipe?"
        message={`Are you sure you want to delete "${confirmDelete?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
      />

      {/* TOAST */}
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
    </div>
  );
};

export default LibraryPage;