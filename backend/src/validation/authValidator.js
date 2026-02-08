const { z } = require('zod')

//signup validn
const signupSchema = z.object({
    username: z.string().min(3, "Username must be atleast 3 characters"),
    email: z.email("Invalid email"),
    password: z.string().min(6, "Password must be at least 6 characters")
});

//login validn
const loginSchema = z.object({
    // identifier: z.string().min(1, "Username or Email is required"),
    
    email: z.email("Invalid email format"),
    password: z.string().min(1, "Password is required")
});

module.exports = {
    signupSchema,
    loginSchema
}
