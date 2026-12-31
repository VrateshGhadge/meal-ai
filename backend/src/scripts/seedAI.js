require('dotenv').config(); // before the AI service, which reads the API key when it loads
const mongoose = require('mongoose');
const Recipe = require('../models/recipe');
const { generateRecipeData } = require('../services/aiService');

require('./confirmWipe')('ALL recipes');


const menuPrompts = [
    "fluffy blueberry pancakes",
    "spicy chicken curry indian style",
    "vegan buddha bowl with quinoa",
    "classic italian spaghetti carbonara",
    "mexican beef tacos with salsa",
    "keto avocado salad",
    "chocolate protein smoothie",
    "grilled salmon with asparagus",
    "mediterranean hummus platter",
    "japanese miso ramen"
];


const imageMap = {
    "fluffy blueberry pancakes": "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=800&q=80",
    "spicy chicken curry indian style": "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=800&q=80",
    "vegan buddha bowl with quinoa": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80",
    "classic italian spaghetti carbonara": "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=800&q=80",
    "mexican beef tacos with salsa": "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=800&q=80",
    "keto avocado salad": "https://www.ketofocus.com/wp-content/uploads/keto-avocado-cucumber-salad-2.jpg.webp", // Reusing healthy bowl
    "chocolate protein smoothie": "https://images.unsplash.com/photo-1577805947697-89e18249d767?w=800&q=80",
    "grilled salmon with asparagus": "https://images.unsplash.com/photo-1748712831461-9fbf45338e13?q=80&w=445&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    "mediterranean hummus platter": "https://images.unsplash.com/photo-1768812910769-d037b90aee77?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    "japanese miso ramen": "https://images.unsplash.com/photo-1623341214825-9f4f963727da?w=800&q=80"
};

const getBackupRecipe = (prompt) => {
    const backups = {
        "fluffy blueberry pancakes": {
            title: "Fluffy Blueberry Pancakes",
            description: "Classic American breakfast staples with fresh berries.",
            mealType: "breakfast",
            ingredients: ["2 cups flour", "2 eggs", "1 cup blueberries", "maple syrup"],
            steps: ["Mix dry ingredients", "Whisk wet ingredients", "Cook on griddle"],
            nutrition: { calories: 520, protein: "12g" }
        },
        "spicy chicken curry indian style": {
            title: "Spicy Indian Chicken Curry",
            description: "Rich and aromatic curry with tender chicken.",
            mealType: "dinner",
            ingredients: ["500g chicken", "2 onions", "garam masala", "turmeric"],
            steps: ["Sauté onions", "Cook chicken", "Simmer"],
            nutrition: { calories: 650, protein: "45g" } 
        },
        "vegan buddha bowl with quinoa": {
            title: "Vegan Buddha Bowl",
            description: "Healthy bowl with roasted chickpeas and quinoa.",
            mealType: "lunch",
            ingredients: ["Quinoa", "Chickpeas", "Kale", "Tahini"],
            steps: ["Roast chickpeas", "Cook quinoa", "Assemble"],
            nutrition: { calories: 410, protein: "18g" } 
        },
        "classic italian spaghetti carbonara": {
            title: "Classic Spaghetti Carbonara",
            description: "Authentic Roman pasta with egg and cheese sauce.",
            mealType: "dinner",
            ingredients: ["Spaghetti", "Eggs", "Pancetta", "Pecorino"],
            steps: ["Boil pasta", "Crisp pancetta", "Mix with eggs off heat"],
            nutrition: { calories: 780, protein: "28g" }
        },
        "mexican beef tacos with salsa": {
            title: "Mexican Beef Tacos",
            description: "Street-style tacos with fresh salsa.",
            mealType: "lunch",
            ingredients: ["Ground beef", "Corn tortillas", "Lime", "Cilantro"],
            steps: ["Cook beef", "Warm tortillas", "Serve with toppings"],
            nutrition: { calories: 550, protein: "30g" }
        },
        "japanese miso ramen": {
            title: "Authentic Miso Ramen",
            description: "Warming noodle soup with savory miso broth.",
            mealType: "lunch",
            ingredients: ["Ramen noodles", "Miso paste", "Pork belly", "Egg"],
            steps: ["Prepare broth", "Cook noodles", "Assemble"],
            nutrition: { calories: 600, protein: "22g" }
        },
        "grilled salmon with asparagus": {
            title: "Grilled Salmon & Asparagus",
            description: "Light and healthy dinner rich in Omega-3.",
            mealType: "dinner",
            ingredients: ["Salmon fillet", "Asparagus", "Lemon", "Olive oil"],
            steps: ["Season fish", "Grill until flaky", "Serve with lemon"],
            nutrition: { calories: 480, protein: "42g" }
        },
        "chocolate protein smoothie": {
            title: "Chocolate Power Smoothie",
            description: "Perfect post-workout fuel.",
            mealType: "breakfast",
            ingredients: ["Whey protein", "Banana", "Almond milk", "Cocoa"],
            steps: ["Blend all ingredients until smooth"],
            nutrition: { calories: 320, protein: "25g" }
        },
        "keto avocado salad": {
            title: "Keto Avocado Salad",
            description: "High fat, low carb fresh salad.",
            mealType: "lunch",
            ingredients: ["Avocado", "Cucumber", "Olive oil", "Feta"],
            steps: ["Chop veggies", "Toss with dressing"],
            nutrition: { calories: 380, protein: "6g" }
        },
        "mediterranean hummus platter": {
            title: "Mediterranean Hummus Plate",
            description: "Fresh veggies with creamy hummus.",
            mealType: "lunch",
            ingredients: ["Hummus", "Pita", "Olives", "Cucumber"],
            steps: ["Plate hummus", "Arrange sides"],
            nutrition: { calories: 440, protein: "14g" }
        }
    };
    return backups[prompt] || backups["fluffy blueberry pancakes"];
};

const seedLibrary = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URL);
        
        await Recipe.deleteMany({});

        for (const prompt of menuPrompts) {
            console.log(`\n⏳ Cooking: "${prompt}"...`); 
            let data;
            
            try {
                // Try AI
                data = await generateRecipeData(prompt);
            } catch (err) {
                // Fallback
                console.log("⚠️ AI Tired. Using Backup.");
                data = getBackupRecipe(prompt);
            }
            
            data.imageUrl = imageMap[prompt] || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80";

            await Recipe.create({ ...data, isPublic: true });
            
            await new Promise(r => setTimeout(r, 2000));
        }
        console.log("\n🎉 Library Ready!");
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

seedLibrary();