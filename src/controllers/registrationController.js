const Registration = require('../models/Registration');
const Event = require('../models/Event');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');


exports.createRegistration = asyncHandler(async (req, res) => {
  const { eventId } = req.body;
  const attendeeId = req.user._id; 

  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }


  const existing = await Registration.findOne({ event: event._id, attendee: attendeeId });
  if (existing) {
    throw new AppError('You are already registered for this event', 409);
  }

  const currentCount = await Registration.countDocuments({ event: event._id });
  if (currentCount >= event.capacity) {
    throw new AppError('Event is full. No more registrations accepted.', 409);
  }

  try {
    const registration = await Registration.create({
      event: event._id,
      attendee: attendeeId,
    });

    res.status(201).json({
      success: true,
      message: 'Registered for event successfully',
      data: registration,
    });
  } catch (error) {

    if (error.code === 11000) {
      throw new AppError('You are already registered for this event', 409);
    }
    throw error; 
  }
});

exports.myRegistrations = asyncHandler(async (req, res) => {
  const registrations = await Registration.find({ attendee: req.user._id })
    .populate('event', 'title description date city venue capacity category')
    .populate('event.category', 'name')
    .sort({ createdAt: -1 });

  
  const data = [];
  for (const reg of registrations) {
    const plain = reg.toObject();
    if (plain.event) {
      plain.event.registrationsCount = await Registration.countDocuments({
        event: plain.event._id,
      });
    }
    data.push(plain);
  }

  res.status(200).json({
    success: true,
    total: data.length,
    data,
  });
});

exports.cancelRegistration = asyncHandler(async (req, res) => {
  const registration = await Registration.findById(req.params.id);

  if (!registration) {
    throw new AppError('Registration not found', 404);
  }

  if (String(registration.attendee) !== String(req.user._id)) {
    throw new AppError('You can only cancel your own registrations', 403);
  }

  await registration.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Registration cancelled successfully',
  });
});
