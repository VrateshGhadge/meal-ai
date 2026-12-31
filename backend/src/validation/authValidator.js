const { z } = require('zod')

//signup validn
const signupSchema = z.object({
    username: z.string("Username is required").min(3, "Username must be at least 3 characters"),
    email: z.email("Invalid email"),
    password: z.string("Password is required").min(6, "Password must be at least 6 characters")
});

//login validn
const loginSchema = z.object({
    email: z.email("Invalid email format"),
    password: z.string("Password is required").min(1, "Password is required")
});

module.exports = {
    signupSchema,
    loginSchema
}
