/**
 * Announcement controller.
 *
 * Admins send announcements to one event's attendees (Socket.io room),
 * everyone can read the announcement history for an event.
 */
const Event = require('../models/Event');
const Message = require('../models/Message');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getIO } = require('../config/socket');

// POST /api/announcements  { eventId, text }  (admin only)
exports.createAnnouncement = asyncHandler(async (req, res) => {
  const { eventId, text } = req.body;

  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  // sender is always the logged-in admin from the token
  const message = await Message.create({
    event: event._id,
    sender: req.user._id,
    text,
  });

  // include the admin's name in the broadcast and in the saved response
  await message.populate('sender', 'name email');

  // broadcast the SAVED message only to this event's room
  getIO().to(String(event._id)).emit('announcement', {
    _id: message._id,
    event: message.event,
    text: message.text,
    sender: message.sender,
    createdAt: message.createdAt,
  });

  res.status(201).json({
    success: true,
    message: 'Announcement sent successfully',
    data: message,
  });
});

// GET /api/announcements/:eventId  (public)
exports.getAnnouncements = asyncHandler(async (req, res) => {
  const messages = await Message.find({ event: req.params.eventId })
    .sort({ createdAt: 1 }) // oldest -> newest
    .populate('sender', 'name email'); // show who sent it

  res.status(200).json({
    success: true,
    total: messages.length,
    data: messages,
  });
});
