// Centralized error handling: every thrown error and every next(err) ends up here
const http = require('http');
const HttpError = require('../utils/HttpError');

// PostgreSQL error code for a broken UNIQUE constraint
const UNIQUE_VIOLATION = '23505';

// No route above matched the request
function notFound(req, res, next) {
    next(new HttpError(404, `Route ${req.method} ${req.originalUrl} not found`));
}

// Express knows that this is an error handler because it has 4 arguments
function errorHandler(err, req, res, next) {
    // A response was already sent, so let Express close the connection
    if (res.headersSent) {
        return next(err);
    }

    let status = err.status || 500;
    let message = err.message;

    // email is the only UNIQUE column that the client can fill in
    if (err.code === UNIQUE_VIOLATION) {
        status = 409;
        message = 'Another profile already uses this email address';
    }
    // express.json() throws this error when the body is not valid JSON
    if (err.type === 'entity.parse.failed') {
        message = 'Request body contains invalid JSON';
    }
    // Do not send database or server details to the client, only log them
    if (status >= 500) {
        console.error(err);
        message = 'Internal server error';
    }

    const response = { status, error: http.STATUS_CODES[status], message };
    if (err.details) {
        response.details = err.details;
    }
    res.status(status).json(response);
}

module.exports = { notFound, errorHandler };
