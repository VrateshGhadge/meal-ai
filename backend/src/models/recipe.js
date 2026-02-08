const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const recipeSchema = new Schema({
  title: {
    type: String,
    required: true,
  },
  ingredients: {
    type: [String],
    required: true,
  },
  steps: {
    type: [String],
    required: true,
  },
  mealType: {
    type: String,
    enum: ['breakfast', 'lunch', 'dinner'], 
    required: true,
  },
  nutrition: {
    calories: { type: Number, default: 0 },
    protein: { type: String, default: "0g" },
    carbs: { type: String, default: "0g" }, 
    fat: { type: String, default: "0g" }
  },
  imageUrl: {
    type: String,
    required: false
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  isAiGenerated: {  
    type: Boolean,
    default: false
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false 
  }
}, { timestamps: true });

const Recipe = mongoose.models.Recipe || mongoose.model('Recipe', recipeSchema);
module.exports = Recipe;