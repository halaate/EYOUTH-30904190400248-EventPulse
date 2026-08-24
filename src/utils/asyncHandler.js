/**
 * Wraps an async controller so any thrown/rejected error is passed
 * to the central error handler instead of crashing the process.
 *
 * Usage:  router.get('/', asyncHandler(controllerFn));
 *
 * Without this, every controller would need its own try/catch block.
 */
module.exports = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
