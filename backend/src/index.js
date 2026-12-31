// Load env first: the other files read it when they load
require('dotenv').config();

const connectDB = require('./config/db')
const app = require('./app')

if ((process.env.JWT_SECRET || '').length < 32) {
    console.warn('JWT_SECRET is shorter than 32 characters and could be guessed. Use a long random value.')
}

connectDB();

// Start server
const PORT = process.env.PORT || 3000
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on port ${PORT}`)
})
