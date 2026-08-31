const express = require('express')
const dotenv = require('dotenv')
const cors = require('cors')

// Load env first
dotenv.config();

const connectDB = require('./config/db')
const userRouter = require('./routes/userRoutes')
const recipeRouter = require('./routes/recipeRoutes')
const mealPlanRouter = require('./routes/mealPlanRoutes')
const aiRouter = require('./routes/aiRoutes');

const app = express()

// CORS Configuration
app.use(
    cors({
        origin: ["http://localhost:5173", "http://localhost:8443"],
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
        credentials: true,
        allowedHeaders: ['Content-Type', "Authorization"]
    })
)

// Body parser middleware
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`)
    next()
})

// Database connection
connectDB();

// Routes - IMPORTANT: Order matters! Put health check BEFORE other routes
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: {
            rss: Math.round(process.memoryUsage().rss / 1024 / 1024) + 'MB',
            heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + 'MB',
            heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + 'MB'
        }
    })
})

// API Routes
app.use('/api/auth', userRouter)
app.use('/api/recipes', recipeRouter)
app.use('/api/meal-plans', mealPlanRouter)
app.use('/api/ai', aiRouter)

// 404 handler - must be LAST
app.use((req, res) => {
    console.log(`404 - Route not found: ${req.method} ${req.url}`)
    res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`
    })
})

// Global error handler - must be AFTER all routes
app.use((err, req, res, next) => {
    console.error('Error:', err)
    
    // Mongoose validation error
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            success: false,
            message: 'Validation Error',
            errors: Object.values(err.errors).map(e => e.message)
        })
    }
    
    // Mongoose cast error
    if (err.name === 'CastError') {
        return res.status(400).json({
            success: false,
            message: 'Invalid ID format'
        })
    }
    
    // Mongoose duplicate key error
    if (err.code === 11000) {
        return res.status(409).json({
            success: false,
            message: 'Duplicate key error',
            field: Object.keys(err.keyPattern)[0]
        })
    }
    
    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            success: false,
            message: 'Invalid token'
        })
    }
    
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
            success: false,
            message: 'Token expired'
        })
    }
    
    // Default error
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    })
})

// Start server
const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`)
    console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`)
    console.log(`🔌 API Routes:`)
    console.log(`   ❤️  /health - Health check`)
    console.log(`   📁 /api/auth - Authentication routes`)
    console.log(`   📁 /api/recipes - Recipe management`)
    console.log(`   📁 /api/meal-plans - Meal plan management`)
    console.log(`   📁 /api/ai - AI recipe generation`)
})


// const express = require('express')
// const dotenv = require('dotenv')
// const cors = require('cors')

// dotenv.config();

// const connectDB = require('./config/db')
// const userRouter = require('./routes/userRoutes')
// const recipeRouter = require('./routes/recipeRoutes')
// const mealPlanRouter = require('./routes/mealPlanRoutes')
// const aiRouter = require('./routes/aiRoutes');




// const app = express()


// app.use(
//     cors({
//         origin: ["http://localhost:5173", "http://localhost:8443"],
//         // 👇 Add "PATCH" to this list
//         methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
//         credentials: true,
//         allowedHeaders: ['Content-Type', "Authorization"]
//     })
// )


// app.use(express.json())

// app.use('/api/auth', userRouter)
// app.use('/api/recipes', recipeRouter)
// app.use('/api/meal-plans', mealPlanRouter)  // ✅ FIXED: Changed from /api/meals to /api/meal-plans
// app.use('/api/ai', aiRouter);

// connectDB();

// //routes
// const PORT = process.env.PORT || 3000
// app.listen(PORT, ()=>{
//     console.log(`Server is running on port ${PORT}`);
// })