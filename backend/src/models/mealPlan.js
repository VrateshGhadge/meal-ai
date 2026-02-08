const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const mealPlanSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    date: {
        type: String, // "YYYY-MM-DD"
        required: true
    },
    meals: [
        {
            mealType: {
                type: String,
                enum: ['breakfast', 'lunch', 'dinner'],
                required: true 
            },
            recipeId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Recipe',
                required: true
            },
            isCompleted: {
                type: Boolean,
                default: false
            }
        }
    ]
}, {
    timestamps: true
});

mealPlanSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('MealPlan', mealPlanSchema);