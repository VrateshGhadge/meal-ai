const MealPlan = require('../models/mealPlan');
const Recipe = require('../models/recipe');
const mongoose = require('mongoose'); 


async function createMealPlan(req, res) {
    try {
        const userId = req.user.id || req.user._id;
        const { date, startDate, endDate } = req.body;

        if (!date && (!startDate || !endDate)) {
            return res.status(400).json({
                success: false,
                msg: "Date is required to create a meal plan."
            });
        }

        const existingPlan = await MealPlan.findOne({ userId, date });
        if (existingPlan) {
            return res.status(200).json({ success: true, data: existingPlan });
        }

        const newMealPlan = new MealPlan({
            userId,
            date: date || startDate,
            meals: [] // added through updateMeal, which checks access to each recipe
        });

        await newMealPlan.save();

        res.status(201).json({
            success: true,
            data: newMealPlan
        });

    } catch (err) {
        console.error("Create Plan Error:", err);
        res.status(500).json({ success: false, msg: "Server Error" });
    }
}

async function getMyMealPlans(req, res) {
    try {
        const userId = req.user.id;

        const mealPlans = await MealPlan.find({ userId }).sort({ startDate: 1 });

        return res.status(200).json({
            success: true,
            count: mealPlans.length,
            mealPlans,
        });
    } catch (err) {
        console.error("Get Meal Plans Error:", err); 
        return res.status(500).json({
            success: false, 
            msg: "Failed to fetch meal plan", 
        });
    }
}

async function getTodaysMeals(req, res) {
    try {
        const userId = req.user.id || req.user._id;
        const today = new Date().toISOString().split('T')[0];

        const mealPlan = await MealPlan.findOne({ 
            userId: userId, 
            date: today 
        }).populate('meals.recipeId');

        if (!mealPlan) {
            return res.status(200).json({ success: true, data: null });
        }

        res.status(200).json({ 
            success: true, 
            data: mealPlan 
        });

    } catch (error) {
        console.error("Get Today's Meals Error:", error);
        res.status(500).json({ message: "Server Error" });
    }
}

async function updateMeal(req, res) {
    try {
        const userId = req.user.id || req.user._id;
        const mealPlanId = req.params.mealPlanId;
        const { date, mealType, recipeId } = req.body;

        const mealPlan = await MealPlan.findOne({ _id: mealPlanId, userId });

        if (!mealPlan) {
            return res.status(404).json({ success: false, msg: "Meal plan not found" });
        }

        // The response includes the full recipe, so only allow ones this user may see.
        const canUseRecipe = mongoose.isValidObjectId(recipeId) && await Recipe.exists({
            _id: recipeId,
            $or: [{ user: userId }, { isPublic: true }]
        });
        if (!canUseRecipe) {
            return res.status(404).json({ success: false, msg: "Recipe not found" });
        }

        mealPlan.meals.push({
            date: date,
            mealType: mealType,
            recipeId: recipeId,
            isCompleted: false
        });

        await mealPlan.save();
        await mealPlan.populate('meals.recipeId');

        res.json({
            success: true,
            msg: "Meal added successfully",
            data: mealPlan
        });

    } catch (err) {
        console.error("Update Meal Error:", err);
        res.status(500).json({ msg: "Failed to update meal" });
    }
}

async function deleteMealPlan(req, res) {
    try {
        const userId = req.user.id || req.user._id;
        const { mealPlanId, mealId } = req.params;

        const updatedPlan = await MealPlan.findOneAndUpdate(
            { _id: mealPlanId, userId },
            { 
                $pull: { 
                    meals: { _id: new mongoose.Types.ObjectId(mealId) } 
                } 
            }, 
            { new: true }
        ).populate('meals.recipeId');

        if (!updatedPlan) {
            return res.status(404).json({ success: false, msg: "Plan not found" });
        }

        res.json({
            success: true,
            data: updatedPlan
        });

    } catch (err) {
        console.error("Delete Meal Error:", err);
        res.status(500).json({ msg: "Server Error" });
    }
}

module.exports = {
    createMealPlan,
    getMyMealPlans,
    getTodaysMeals,
    updateMeal,
    deleteMealPlan
};