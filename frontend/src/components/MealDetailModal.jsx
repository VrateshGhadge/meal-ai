import React, { useEffect, useState } from 'react';
import { toggleRecipeVisibility } from '../api/mealsApi';

export const MealDetailModal = ({ meal, isOpen, onClose, showShareButton = true }) => {
    const [isSharing, setIsSharing] = useState(false);
    const [isPublic, setIsPublic] = useState(false);
    
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    useEffect(() => {
        if (meal && meal.recipeId) {
            setIsPublic(meal.recipeId.isPublic || false);
        } else if (meal) {
            setIsPublic(meal.isPublic || false);
        }
    }, [meal]);

    if (!isOpen || !meal) return null;

    const recipe = meal.recipeId || meal; 
    const ingredients = recipe.ingredients || [];
    const steps = recipe.steps || recipe.instructions || [];

    const handleToggleVisibility = async () => {
        const recipeId = recipe._id;
        if (!recipeId) return;

        setIsSharing(true);
        try {
            const newStatus = !isPublic;
            await toggleRecipeVisibility(recipeId, newStatus);
            setIsPublic(newStatus);
            
            alert(newStatus ? "Recipe is now public! 🌍" : "Recipe is now private 🔒");
        } catch (error) {
            console.error("Failed to toggle visibility:", error);
            alert("Failed to update recipe visibility");
        } finally {
            setIsSharing(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-4xl max-h-[85vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row min-h-0">
                <div className="w-full md:w-2/5 bg-slate-100 relative h-48 md:h-auto shrink-0"> 
                    <img 
                        src={recipe.imageUrl || "https://placehold.co/600x800"} 
                        alt={recipe.title} 
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-6 text-white">
                         <span className="text-xs font-bold uppercase tracking-wider opacity-80 mb-1">
                            {recipe.mealType || "Recipe"}
                         </span>
                         <h2 className="text-2xl md:text-3xl font-black leading-tight mb-3">
                            {recipe.title}
                         </h2>
                         <div className="flex flex-wrap gap-2">
                             <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold border border-white/10">
                                🔥 {recipe.nutrition?.calories || 0} kcal
                             </span>
                             <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold border border-white/10">
                                💪 {recipe.nutrition?.protein || "0g"}
                             </span>
                         </div>
                    </div>
                </div>

                <div className="w-full md:w-3/5 flex flex-col bg-white relative overflow-hidden">        
                    <button 
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-500 transition-colors z-10"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>

                    <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 scroll-smooth min-h-0">
                        <div>
                            <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                                🥦 Ingredients
                                <span className="bg-slate-100 text-slate-600 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full">
                                    {ingredients.length} Items
                                </span>
                            </h3>
                            <ul className="grid grid-cols-1 gap-2">
                                {ingredients.map((item, idx) => (
                                    <li key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100/50">
                                        <div className="w-2 h-2 rounded-full bg-green-500 shrink-0"></div>
                                        <span className="text-slate-700 font-medium text-sm">{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <hr className="border-slate-100" />

                        <div>
                            <h3 className="text-xl font-bold text-slate-800 mb-4">👨‍🍳 Instructions</h3>
                            <div className="space-y-6 pb-4">
                                {steps.map((step, idx) => (
                                    <div key={idx} className="flex gap-4 group">
                                        <div className="shrink-0 w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
                                            {idx + 1}
                                        </div>
                                        <p className="text-slate-600 leading-relaxed mt-1 text-sm border-l-2 border-slate-100 pl-4">
                                            {step}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                    
                    <div className="p-4 border-t border-slate-100 bg-slate-50/50 shrink-0 z-20 space-y-3">
                        {showShareButton && (
                            <button 
                                onClick={handleToggleVisibility}
                                disabled={isSharing}
                                className={`w-full py-3 rounded-xl font-bold text-sm transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2 ${
                                    isPublic 
                                        ? 'bg-emerald-600 text-white hover:bg-emerald-700' 
                                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                }`}
                            >
                                {isSharing ? '...' : isPublic ? '🌍 Public' : '🔒 Make Public'}
                            </button>
                        )}
                        
                        <button 
                            onClick={onClose}
                            className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition-all shadow-lg active:scale-95"
                        >
                            Start Cooking! 🍳
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};