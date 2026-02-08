const express = require('express')
const dotenv = require('dotenv')
const cors = require('cors')

dotenv.config();

const connectDB = require('./config/db')
const userRouter = require('./routes/userRoutes')
const recipeRouter = require('./routes/recipeRoutes')
const mealPlanRouter = require('./routes/mealPlanRoutes')
const aiRouter = require('./routes/aiRoutes');




const app = express()


app.use(
    cors({
        origin: "http://localhost:5173",
        // 👇 Add "PATCH" to this list
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
        credentials: true,
        allowedHeaders: ['Content-Type', "Authorization"]
    })
)


app.use(express.json())

app.use('/api/auth', userRouter)
app.use('/api/recipes', recipeRouter)
app.use('/api/meal-plans', mealPlanRouter)  // ✅ FIXED: Changed from /api/meals to /api/meal-plans
app.use('/api/ai', aiRouter);

connectDB();

//routes
const PORT = 3000
app.listen(PORT || 3000, ()=>{
    console.log(`Server is running on port ${PORT}`);
})