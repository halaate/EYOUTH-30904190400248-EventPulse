const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');


function publicUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}


exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

 
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('Email is already registered', 409);
  }

  
  const user = await User.create({ name, email, password, role: 'attendee' });

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    token: generateToken(user),
    data: publicUser(user),
  });
});


exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

 
  const user = await User.findOne({ email }).select('+password');

 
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
