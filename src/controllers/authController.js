/**
 * Auth controller - register and login.
 */
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

// small helper so we only ever send safe fields to the client
function publicUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  // friendly duplicate-email check (the unique index is the second layer)
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('Email is already registered', 409);
  }

  // the User model hashes the password automatically before saving
  const user = await User.create({ name, email, password, role: 'attendee' });

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    token: generateToken(user),
    data: publicUser(user),
  });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // password has select:false in the schema, so request it explicitly here
  const user = await User.findOne({ email }).select('+password');

  // same message for both cases so we don't reveal which emails exist
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }

  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    token: generateToken(user),
    data: publicUser(user),
  });
});
