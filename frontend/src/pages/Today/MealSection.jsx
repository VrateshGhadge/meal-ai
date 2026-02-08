import React from 'react';
import { DailyMealCard } from "../dashboard/DailyMealCard"; 

// 👇 1. Ensure 'onDelete' is destructured here
export const MealSection = ({ title, meals, onView, onDelete }) => {
  return (
    <div className="mb-12">
      <div className="flex items-center gap-4 mb-6">
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">{title}</h2>
        <div className="h-px flex-1 bg-linear-to-r from-slate-200 to-transparent"></div>
        <span className="bg-slate-100 text-slate-600 text-xs font-bold px-3 py-1 rounded-full">
          {meals.length}
        </span>
      </div>

      {meals.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {meals.map((meal, index) => (
            <DailyMealCard 
                key={index} // Ideally use meal._id if available
                meal={meal} 
                onView={onView} 
                onDelete={onDelete} 
            />
          ))}
        </div>
      ) : (
        <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center text-slate-400 gap-2 bg-slate-50/50">
          <span className="text-2xl">🍽️</span>
          <p className="font-medium text-sm">No {title.toLowerCase()} planned yet.</p>
        </div>
      )}
    </div>
  );
};