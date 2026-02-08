import { useState, useEffect } from "react";
import { getTodayMeals, updateMeal, deleteMealFromPlan, generateRecipe } from '../../api/mealsApi'; 
import { MealSection } from "./MealSection";
import { MealDetailModal } from "../../components/MealDetailModal";
import { Loader } from "../../components/Loader"; 
import MagicGenerateModal from "../../components/MagicGenerateModal";
import { Toast } from "../../components/Toast"; // 👈 1. Import Toast

export const TodayPage = () => {
    const [meals, setMeals] = useState([]);
    const [mealPlanId, setMealPlanId] = useState(null); 
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedFilter, setSelectedFilter] = useState('all');
    
    // Modal & Toast State
    const [selectedMeal, setSelectedMeal] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isMagicModalOpen, setIsMagicModalOpen] = useState(false);
    const [toast, setToast] = useState(null); // 👈 2. Toast State

    // 1️⃣ FETCH DATA
    useEffect(() => {
        const fetchTodayMeals = async () => {
            try {
                setLoading(true);
                const response = await getTodayMeals();
                
                console.log("Frontend received:", response);

                const data = response.data || {};
                setMealPlanId(data._id); 
                setMeals(data.meals || []);

            } catch (err) {
                console.error("Fetch Error:", err);
                // Keep page-level error for initial load failure
                setError(err.msg || "Something went wrong");
            } finally {
                setLoading(false);
            }
        }
        fetchTodayMeals();
    }, []);

    // 2️⃣ HANDLERS

    const handleViewRecipe = (meal) => {
        setSelectedMeal(meal.recipeId || meal); 
        setIsModalOpen(true);
    };

    // Delete a meal
    const handleDeleteMeal = async (mealId) => {
        if (!mealPlanId) return;
        
        // Optimistic UI Update
        setMeals(prev => prev.filter(m => m._id !== mealId));

        try {
            const res = await deleteMealFromPlan(mealPlanId, mealId);
            if (res && res.data) {
                setMeals(res.data.meals); 
            }
            // ✅ Success Toast (Optional but nice)
            setToast({ message: "Meal removed successfully", type: "success" });

        } catch (err) {
            console.error("Failed to delete", err);
            // ❌ Replaced alert with Error Toast
            setToast({ message: "Could not remove meal.", type: "error" });
            
            // Revert optimistic update if needed (optional refinement)
            // const refresh = await getTodayMeals();
            // setMeals(refresh.data?.meals || []);
        }
    };

    // Save changes from Edit Modal
    const handleSaveMeal = async (updatedMeal) => {
        try {
            await updateMeal({
                mealPlanId: mealPlanId, 
                date: new Date().toISOString().split('T')[0],
                mealType: updatedMeal.mealType,
                recipeId: updatedMeal.recipeId || null
            });
            setIsModalOpen(false);

            const response = await getTodayMeals();
            setMeals(response.data?.meals || []);
            
            // ✅ Success Toast
            setToast({ message: "Meal updated successfully!", type: "success" });

        } catch (err) {
            console.error("MongoDB Save Error:", err);
            // ❌ Use Toast instead of crashing page with setError
            setToast({ message: "Failed to save changes.", type: "error" });
        }
    };

    // Handle AI Generation
    // const handleMagicGenerate = async (prompt) => {
    //     try {
    //         const response = await generateRecipe(prompt);
    //         console.log("🔥 AI DATA RECEIVED:", response.data);

    //         const newMealData = response.data; 
            
    //         if (newMealData && newMealData.meals) {
    //              setMeals(newMealData.meals);
    //         } else {
    //              const refresh = await getTodayMeals();
    //              setMeals(refresh.data?.meals || []);
    //         }
    //         // ✅ Success Toast
    //         setToast({ message: "Magic Recipe Generated! ✨", type: "success" });

    //     } catch (err) {
    //         console.error("Generation Error:", err);
    //         // ❌ Use Toast instead of setError
    //         setToast({ message: "AI Chef had a hiccup. Please try again.", type: "error" });
    //     }
    // };

    const handleMagicGenerate = async (prompt) => {
        try {
            const response = await generateRecipe(prompt);
            console.log("🔥 AI DATA RECEIVED:", response.data); // Look for the Fire Emoji!

            const newMealData = response.data; 
            
            // This logic is correct based on your API
            if (newMealData && Array.isArray(newMealData.meals)) {
                 setMeals(newMealData.meals);
            } else {
                 // Fallback: Re-fetch manually if the AI response structure is weird
                 console.warn("⚠️ AI response missing meals array, refetching...");
                 const refresh = await getTodayMeals();
                 setMeals(refresh.data?.meals || []);
            }
            
            setToast({ message: "Magic Recipe Generated! ✨", type: "success" });

        } catch (err) {
            console.error("Generation Error:", err);
            setToast({ message: "AI Chef had a hiccup. Please try again.", type: "error" });
        }
    };

    if (loading) return <Loader />;

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center font-bold text-red-500">
                {error}
            </div>
        );
    }

    const breakfastMeals = meals.filter(meal => meal.mealType === "breakfast");
    const lunchMeals = meals.filter(meal => meal.mealType === "lunch");
    const dinnerMeals = meals.filter(meal => meal.mealType === "dinner");

    return (
        <div className="min-h-screen bg-[#fcfcfd] bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] bg-size-[16px_16px] text-slate-900 antialiased relative">
            <div className="max-w-6xl mx-auto px-6 py-16">
                
                {/* Header Area */}
                <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-8 mb-16">
                    <div className="space-y-2">
                        <span className="text-blue-600 font-bold tracking-widest text-xs uppercase underline underline-offset-8">Dashboard</span>
                        <h1 className="text-5xl font-black tracking-tight bg-linear-to-r from-slate-900 to-slate-500 bg-clip-text text-transparent">
                            Daily Menu
                        </h1>
                        <p className="text-slate-500 text-lg font-medium">
                            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4">
                        {/* <button 
                            onClick={() => setIsMagicModalOpen(true)}
                            className="w-full sm:w-auto px-6 py-3 bg-linear-to-r from-purple-600 to-indigo-600 text-white font-bold rounded-2xl shadow-lg hover:shadow-purple-200 hover:scale-105 transition-all duration-300 flex items-center justify-center gap-2"
                        >
                            <span className="text-lg">🪄</span> Magic Generate
                        </button> */}
                        <button 
                            onClick={() => setIsMagicModalOpen(true)}
                            className="
                                w-full sm:w-auto px-6 py-3 
                                bg-white/80 backdrop-blur-sm border border-indigo-100
                                text-indigo-600 font-extrabold rounded-2xl 
                                shadow-sm hover:shadow-xl hover:shadow-indigo-100
                                hover:bg-white hover:scale-105 
                                active:scale-95 transition-all duration-300 
                                flex items-center justify-center gap-2
                            "
                        >
                            <span className="text-lg bg-indigo-50 p-1 rounded-lg">🪄</span> 
                            <span>Magic Generate</span>
                        </button>

                        <div className="flex p-1 bg-slate-200/50 backdrop-blur-md rounded-2xl border border-white/50 shadow-inner">
                            {['all', 'breakfast', 'lunch', 'dinner'].map((filter) => (
                                <button
                                    key={filter}
                                    onClick={() => setSelectedFilter(filter)}
                                    className={`px-6 py-2.5 text-sm font-bold rounded-xl transition-all duration-300 ${
                                        selectedFilter === filter
                                            ? 'bg-white text-slate-900 shadow-[0_4px_12px_rgba(0,0,0,0.08)] scale-105'
                                            : 'text-slate-500 hover:text-slate-700'
                                    }`}
                                >
                                    {filter.charAt(0).toUpperCase() + filter.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Content Area */}
                <div className="space-y-20">
                    {(selectedFilter === "all" || selectedFilter === "breakfast") && (
                        <MealSection 
                            title="Breakfast" 
                            meals={breakfastMeals} 
                            onView={handleViewRecipe} 
                            onDelete={handleDeleteMeal} 
                        />
                    )}
                    {(selectedFilter === "all" || selectedFilter === "lunch") && (
                        <MealSection 
                            title="Lunch" 
                            meals={lunchMeals} 
                            onView={handleViewRecipe} 
                            onDelete={handleDeleteMeal} 
                        />
                    )}
                    {(selectedFilter === "all" || selectedFilter === "dinner") && (
                        <MealSection 
                            title="Dinner" 
                            meals={dinnerMeals} 
                            onView={handleViewRecipe} 
                            onDelete={handleDeleteMeal} 
                        />
                    )}
                </div>
            </div>

            {/* Popup Modal */}
            <MealDetailModal 
                meal={selectedMeal} 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveMeal}
                showAddButton={false} 
            />

            {/* AI Generator Modal */}
            <MagicGenerateModal 
                isOpen={isMagicModalOpen} 
                onClose={() => setIsMagicModalOpen(false)} 
                onGenerated={handleMagicGenerate}
            />

            {/* 🟢 TOAST NOTIFICATION */}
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