const HttpError = require('../utils/HttpError');

// Checks parts of the request against Zod schemas, e.g. validate({ body: signupSchema }).
// Handlers read the checked values from req.valid (Express 5 makes req.query read-only).
module.exports = (schemas) => (req, res, next) => {
    req.valid = {};
    for (const [part, schema] of Object.entries(schemas)) {
        const result = schema.safeParse(req[part] ?? {});
        if (!result.success) throw new HttpError(400, result.error.issues[0].message);
        req.valid[part] = result.data;
    }
    next();
};
