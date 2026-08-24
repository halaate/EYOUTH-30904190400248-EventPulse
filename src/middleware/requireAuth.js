/**
 * Authentication middleware.
 *
 * Expects an "Authorization: Bearer <token>" header.
 * On success it attaches the logged-in user document to req.user
 * (password excluded). The user is re-loaded from the database so that
 * deleted users or changed roles take effect immediately.
 */
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

module.exports = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const token = header.split(' ')[1];

  // throws JsonWebTokenError / TokenExpiredError -> handled centrally
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AppError('The user for this token no longer exists', 401);
  }

  req.user = user;
  next();
});
