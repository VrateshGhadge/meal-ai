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
const errorHandler = require('./middleware/errorHandler')

if ((process.env.JWT_SECRET || '').length < 32) {
    console.warn('JWT_SECRET is shorter than 32 characters and could be guessed. Use a long random value.')
}

const app = express()

// CORS Configuration
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:8443",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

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
app.use(errorHandler)

// Start server
const PORT = process.env.PORT || 3000
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on port ${PORT}`)
})