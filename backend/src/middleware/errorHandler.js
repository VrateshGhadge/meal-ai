const HttpError = require('../utils/HttpError');

function describe(err) {
    if (err instanceof HttpError) return { status: err.status, message: err.message };
    if (err.name === 'ValidationError') {
        return { status: 400, message: Object.values(err.errors).map(e => e.message).join(', ') };
    }
    if (err.name === 'CastError') return { status: 400, message: 'Invalid ID format' };
    if (err.code === 11000) return { status: 409, message: 'That already exists' };
    if (err.type === 'entity.parse.failed') return { status: 400, message: 'The request is not valid JSON' };
    if (err.expose) return { status: err.status, message: err.message }; // other body parser errors
    return { status: 500, message: 'Something went wrong. Please try again.' };
}

// Every error ends up here: Express 5 also forwards errors from async handlers,
// so controllers don't need their own try/catch.
module.exports = (err, req, res, next) => {
    if (res.headersSent) return next(err);

    const { status, message } = describe(err);
    if (status >= 500) console.error(`${req.method} ${req.path} failed:`, err);
    res.status(status).json({ success: false, message });
};
