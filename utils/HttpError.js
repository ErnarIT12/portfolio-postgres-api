// Error with an HTTP status code. Controllers and middleware pass it to next(),
// and the error handler in app.js turns it into a JSON response.
class HttpError extends Error {
    constructor(status, message, details) {
        super(message);
        this.status = status;
        this.details = details;
    }
}

module.exports = HttpError;
