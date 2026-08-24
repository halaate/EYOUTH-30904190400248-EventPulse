/**
 * Role-based authorization. Use AFTER requireAuth.
 *
 * Usage:
 *   router.post('/', requireAuth, requireRole('admin'), controller.create)
 *   router.post('/', requireAuth, requireRole('admin', 'attendee'), ...)
 */
const AppError = require('../utils/AppError');

module.exports = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return next(
      new AppError('You do not have permission to perform this action', 403)
    );
  }
  next();
};
