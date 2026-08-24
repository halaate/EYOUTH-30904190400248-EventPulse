/**
 * User model.
 * Roles are limited to "attendee" and "admin".
 * The password is hashed before saving and hidden from normal queries.
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      // never returned by default when querying users
      select: false,
    },
    role: {
      type: String,
      enum: ['attendee', 'admin'],
      default: 'attendee',
    },
  },
  { timestamps: true }
);

// Hash the password with bcrypt whenever it is created or changed.
// (async hook without a "next" callback - the mongoose 9 style)
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Helper used at login time to compare a plain password with the hash
userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
