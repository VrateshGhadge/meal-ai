const mongoose = require('mongoose');
const Recipe = require('../models/recipe');
const MealPlan = require('../models/mealPlan');
const User = require('../models/user');
require('dotenv').config();

require('./confirmWipe')('ALL recipes and ALL meal plans');

const seed = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URL);
        
        const allUsers = await User.find({});
        
        if (allUsers.length === 0) {
            throw new Error("No users found! Please create an account in the app first.");
        }

        console.log(`found ${allUsers.length} users. Preparing data...`);

        await Recipe.deleteMany({});
        await MealPlan.deleteMany({}); 


        const recipes = await Recipe.insertMany([
            {
                title: 'Veg Fried Rice',
                ingredients: ['rice', 'soy sauce', 'carrots', 'peas'],
                steps: ['Boil rice', 'Stir fry veggies', 'Mix everything'],
                mealType: 'lunch',
                user: allUsers[0]._id 
            },
            {
                title: 'Classic Omelette',
                ingredients: ['2 eggs', 'salt', 'pepper', 'butter'],
                steps: ['Beat eggs', 'Heat butter in pan', 'Cook until fluffy'],
                mealType: 'breakfast',
                user: allUsers[0]._id
            }
        ]);

        console.log('📚 Recipes created in Library...');

        const today = new Date().toISOString().split('T')[0];
        const mealPlans = [];

        allUsers.forEach(user => {
            mealPlans.push({
                userId: user._id,
                recipeId: recipes[0]._id, 
                mealType: 'lunch',
                date: today
            });
            mealPlans.push({
                userId: user._id,
                recipeId: recipes[1]._id, 
                mealType: 'breakfast',
                date: today
            });
        });

        await MealPlan.insertMany(mealPlans);   
        process.exit();

    } catch (err) {
        process.exit(1);
    }
};

seed();