const { z } = require('zod');

const objectId = (name) => z.string(`Invalid ${name}`).regex(/^[0-9a-f]{24}$/i, `Invalid ${name}`);
const mealType = z.enum(['breakfast', 'lunch', 'dinner'], 'Meal type must be breakfast, lunch or dinner');

// The user's own calendar day. Only the browser knows it, so the frontend sends it.
const date = z.iso.date('Date must look like 2026-01-31');

const recipeParams = z.object({ recipeId: objectId('recipe ID') });
const visibilityBody = z.object({ isPublic: z.boolean('isPublic must be true or false') });
const generateBody = z.object({
    prompt: z.string('Prompt is required').trim()
        .min(1, 'Prompt is required')
        .max(500, 'Prompt must be 500 characters or fewer'),
    date: date.optional()
});

module.exports = { objectId, mealType, date, recipeParams, visibilityBody, generateBody };
