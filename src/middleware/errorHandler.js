/**
 * Central error handler - MUST be the last middleware in app.js.
 *
 * It understands:
 *  - AppError            -> its own status code and message
 *  - Mongoose ValidationError -> 400 with a list of field errors
 *  - Invalid ObjectIds (CastError) -> 400
 *  - Duplicate key (code 11000)    -> 409
 *  - JWT problems                  -> 401
 *  - anything else                 -> generic 500
 *
 * Stack traces are only printed to the server console for real bugs -
 * they are NEVER included in HTTP responses (safe in production).
 */
const AppError = require('../utils/AppError');

// eslint-disable-next-line no-unused-vars
module.exports = (error, req, res, next) => {
  let err = error;

  // ---- translate known error types into clean AppErrors ----

  if (!(err instanceof AppError)) {
    // e.g. GET /api/events/not-a-valid-id
    if (err.name === 'CastError') {
      err = new AppError(`Invalid value for "${err.path}"`, 400);
    }

    // duplicate unique field, e.g. an email that already exists (E11000)
    if (err.code === 11000) {
      const field = Object.keys(err.keyValue || {})[0] || 'value';
      err = new AppError(`That ${field} is already in use`, 409);
    }

    // mongoose schema validation failed
    if (err.name === 'ValidationError') {
      const errors = Object.values(err.errors).map((e) => ({
        field: e.path,
        message: e.message,
      }));
      err = new AppError('Validation failed', 400);
      err.errors = errors;
    }

    // bad or expired JWT tokens
    if (err.name === 'JsonWebTokenError') {
      err = new AppError('Invalid token', 401);
    }
    if (err.name === 'TokenExpiredError') {
      err = new AppError('Token expired', 401);
    }
  }

  const statusCode = err.statusCode || 500;
  const isServerError = statusCode >= 500;

  if (isServerError) {
    // real bugs should still be visible in the server logs
    console.error('Unexpected error:', err);
  }

  const body = {
    success: false,
    // never leak internal details to clients on unexpected crashes
    message: isServerError ? 'Something went wrong on the server' : err.message,
  };

  // attach the field-level list coming from validation failures
  if (err.errors && Array.isArray(err.errors)) {
    body.errors = err.errors;
  }

  res.status(statusCode).json(body);
};
