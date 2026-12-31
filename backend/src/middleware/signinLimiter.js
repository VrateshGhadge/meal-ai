const { rateLimit } = require('express-rate-limit');

// Slows down password guessing: 10 failed sign-ins per account every 15 minutes.
// Counted per email, not per IP, because behind Render's proxy many users can
// appear to share one IP and would lock each other out.
module.exports = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => String(req.body?.email).trim().toLowerCase(),
    message: { msg: "Too many failed sign-in attempts. Please try again in 15 minutes." }
});
