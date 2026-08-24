/**
 * Registration model (one attendee registered for one event).
 *
 * The unique compound index below is the second layer of protection
 * against duplicate registrations: even if the controller check is
 * bypassed, MongoDB itself refuses two identical (event, attendee) pairs.
 */
const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event is required'],
    },
    attendee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Attendee is required'],
    },
  },
  { timestamps: true }
);

// the same attendee cannot register for the same event twice
registrationSchema.index({ event: 1, attendee: 1 }, { unique: true });

module.exports = mongoose.model('Registration', registrationSchema);
