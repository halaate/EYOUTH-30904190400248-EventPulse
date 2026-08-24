/**
 * Custom error class for expected ("operational") errors.
 *
 * Throw this anywhere in controllers to send a clean
 * error response with a specific HTTP status code:
 *
 *   throw new AppError('Event not found', 404);
 */
class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    // same value as statusCode, provided for convenience
    this.status = statusCode;
    // tells the central error handler this error is intentional,
    // not a bug that needs a generic 500 response
    this.isOperational = true;
  }
}

module.exports = AppError;
