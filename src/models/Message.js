/**
 * Message model - used for event announcements sent by admins.
 */
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event is required'],
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Message text is required'],
      trim: true,
    },
  },
  { timestamps: true }
);

// fast lookup of all announcements for one event, oldest first
messageSchema.index({ event: 1, createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);
