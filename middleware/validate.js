// Validation middleware: runs before the controller and stops bad requests with 400
const HttpError = require('../utils/HttpError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// The biggest number that fits into the SERIAL (integer) column
const MAX_ID = 2147483647;
// Required fields and their VARCHAR limits from database/schema.sql
const REQUIRED_FIELDS = { name: 100, email: 150, professional_title: 100 };

// In Express 5 req.body is undefined when the request has no JSON body
function isObject(body) {
    return body !== null && typeof body === 'object' && !Array.isArray(body);
}

// :id in the URL must be a positive whole number (1, 2, 3 ...)
function validateId(req, res, next) {
    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
        return next(new HttpError(400, `Invalid id "${id}". Id must be a positive integer`));
    }
    // The format is correct, but the table cannot have such an id
    if (Number(id) > MAX_ID) {
        return next(new HttpError(404, `Profile with id ${id} not found`));
    }
    next();
}

// ?title=a&title=b gives an array instead of a string
function validateTitleFilter(req, res, next) {
    const { title } = req.query;

    if (title !== undefined && typeof title !== 'string') {
        return next(new HttpError(400, 'Query parameter title must be a single value'));
    }
    next();
}

// POST and PUT /api/profiles: name, email and professional_title are required, bio is optional
function validateProfile(req, res, next) {
    if (!isObject(req.body)) {
        return next(new HttpError(400, 'Request body must be a JSON object'));
    }

    const errors = [];

    for (const [field, maxLength] of Object.entries(REQUIRED_FIELDS)) {
        const value = req.body[field];

        if (typeof value !== 'string' || value.trim() === '') {
            errors.push(`${field} is required and must be a non-empty string`);
        } else if (value.trim().length > maxLength) {
            errors.push(`${field} must be at most ${maxLength} characters`);
        } else if (field === 'email' && !EMAIL_REGEX.test(value.trim())) {
            errors.push('email must be a valid email address');
        }
    }

    const { bio } = req.body;
    if (bio !== undefined && bio !== null && typeof bio !== 'string') {
        errors.push('bio must be a string');
    }

    if (errors.length > 0) {
        return next(new HttpError(400, 'Validation failed', errors));
    }
    next();
}

module.exports = { validateId, validateTitleFilter, validateProfile };
