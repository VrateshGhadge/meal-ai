// An error whose message is safe to show to the user.
// Throw it anywhere in a route; middleware/errorHandler.js sends the response.
class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

module.exports = HttpError;
