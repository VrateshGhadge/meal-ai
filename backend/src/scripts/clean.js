require('dotenv').config();
const mongoose = require('mongoose');
const Recipe = require('../models/recipe'); 

require('./confirmWipe')('ALL recipes');

mongoose.connect(process.env.MONGO_URL)
  .then(async () => {
    console.log("🔥 Connected to DB. Deleting all recipes...");
    await Recipe.deleteMany({});
    console.log("✅ All recipes deleted.");
    process.exit();
  })
  .catch(err => console.error(err));