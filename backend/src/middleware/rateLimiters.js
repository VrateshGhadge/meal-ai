const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const HOUR = 60 * 60 * 1000;
const AI_DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT) || 10;

// Counts are kept in memory, so they start again when the server restarts.
const limiter = ({ message, ...options }) => rateLimit({ ...options, message: { success: false, message } });

// Slows down password guessing: 10 failed sign-ins per account every 15 minutes.
// Counted per email, so guesses from many addresses still add up.
const signinLimiter = limiter({
    windowMs: HOUR / 4,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => String(req.body?.email).trim().toLowerCase(),
    message: 'Too many failed sign-in attempts. Please try again in 15 minutes.'
});

// Render is behind Cloudflare, so req.ip is the proxy. Cloudflare puts the
// visitor's address in this header and rejects requests that try to fake it.
const signupLimiter = limiter({
    windowMs: HOUR,
    limit: 20,
    keyGenerator: (req) => ipKeyGenerator(req.get('cf-connecting-ip') || req.ip),
    message: 'Too many sign-up attempts. Please try again in an hour.'
});

// The OpenRouter key has one daily quota for the whole app. Failed generations
// don't count against the user.
const recipeLimiter = limiter({
    windowMs: 24 * HOUR,
    limit: AI_DAILY_LIMIT,
    skipFailedRequests: true,
    keyGenerator: (req) => req.userId,
    message: `You've reached the limit of ${AI_DAILY_LIMIT} AI recipes a day. Please try again tomorrow.`
});

module.exports = { signinLimiter, signupLimiter, recipeLimiter };
