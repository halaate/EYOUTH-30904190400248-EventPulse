const Event = require('../models/Event');
const Message = require('../models/Message');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getIO } = require('../config/socket');


exports.createAnnouncement = asyncHandler(async (req, res) => {
  const { eventId, text } = req.body;

  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  const message = await Message.create({
    event: event._id,
    sender: req.user._id,
    text,
  });

  await message.populate('sender', 'name email');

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

exports.getAnnouncements = asyncHandler(async (req, res) => {
  const messages = await Message.find({ event: req.params.eventId })
    .sort({ createdAt: 1 }) 
    .populate('sender', 'name email');

  res.status(200).json({
    success: true,
    total: messages.length,
    data: messages,
  });
});
