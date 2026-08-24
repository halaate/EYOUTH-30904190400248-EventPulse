/**
 * Reusable validation middleware for express-validator.
 *
 * Place it AFTER a validation chain in the route definition:
 *
 *   router.post('/', registerRules, validate, controller.register)
 *
 * If any rule failed, it answers with HTTP 422 and a list of
 * field-specific errors; otherwise the request continues normally.
 */
const { validationResult } = require('express-validator');

module.exports = (req, res, next) => {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next(); // everything is fine -> continue to the controller
  }

  // convert express-validator's result into a simple, readable list
  const errors = result.array().map((error) => ({
    field: error.path,
    message: error.msg,
  }));

  return res.status(422).json({
    success: false,
    message: 'Validation failed',
    errors,
  });
};
