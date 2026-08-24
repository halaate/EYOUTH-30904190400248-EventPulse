/**
 * Event controller - public browsing + admin CRUD.
 *
 * GET /api/events supports combining:
 *   filtering (?category=&city=&startDate=&endDate=)
 *   text search (?search=keyword - matches title AND description)
 *   sorting     (?sortBy=date|registrations&order=asc|desc)
 *   pagination  (?page=1&limit=10)
 */
const Event = require('../models/Event');
const Category = require('../models/Category');
const Registration = require('../models/Registration');
const Message = require('../models/Message');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// only these fields may be used for sorting (never trust raw query input)
const SORTABLE_FIELDS = ['date', 'registrations'];
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

// escape user input before putting it inside a RegExp
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// build the MongoDB filter object from the query string
async function buildFilter(query) {
  const filter = {};

  // ?category= accepts the category NAME (easier to use) or its ObjectId
  if (query.category) {
    const value = String(query.category).trim();
    if (/^[0-9a-fA-F]{24}$/.test(value)) {
      filter.category = value;
    } else {
      const category = await Category.findOne({
        name: new RegExp(`^${escapeRegex(value)}$`, 'i'),
      });
      filter.category = category ? category._id : null; // null -> no results
    }
  }

  if (query.city) {
    filter.city = { $regex: escapeRegex(query.city.trim()), $options: 'i' };
  }

  // date range on the event date (either bound can be used alone)
  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) filter.date.$gte = new Date(query.startDate);
    if (query.endDate) filter.date.$lte = new Date(query.endDate);
  }

  // case-insensitive search in title AND description
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }];
  }

  return filter;
}

// count how many registrations each returned event has and attach it,
// so list/detail responses always have a "registrationsCount" field
async function attachRegistrationCounts(events) {
  if (!Array.isArray(events) || events.length === 0) return events;

  const counts = await Registration.aggregate([
    { $match: { event: { $in: events.map((e) => e._id) } } },
    { $group: { _id: '$event', total: { $sum: 1 } } },
  ]);

  const countByEvent = new Map(counts.map((c) => [String(c._id), c.total]));
  for (const event of events) {
    event.registrationsCount = countByEvent.get(String(event._id)) || 0;
  }
  return events;
}

// GET /api/events  (public)
exports.listEvents = asyncHandler(async (req, res) => {
  const filter = await buildFilter(req.query);

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(
    Math.max(parseInt(req.query.limit, 10) || DEFAULT_PAGE_SIZE, 1),
    MAX_PAGE_SIZE
  );
  const skip = (page - 1) * limit;

  const sortBy = req.query.sortBy || 'date';
  const order = (String(req.query.order).toLowerCase() === 'desc') ? 'desc' : 'asc';

  let data;

  if (SORTABLE_FIELDS.includes(sortBy) && sortBy === 'registrations') {
    // sorting by registration count needs an aggregation with $lookup
    const direction = order === 'desc' ? -1 : 1;
    let docs = await Event.aggregate([
      { $match: filter },
      {
        $lookup: {
          from: Registration.collection.name,
          localField: '_id',
          foreignField: 'event',
          as: 'regs',
        },
      },
      { $addFields: { regCount: { $size: '$regs' } } },
      { $sort: { regCount: direction, _id: 1 } },
      { $skip: skip },
      { $limit: limit },
      { $project: { regs: 0, regCount: 0 } },
    ]);
    // aggregate() returns plain objects -> populate them manually
    data = await Event.populate(docs, [
      { path: 'category', select: 'name description' },
      { path: 'organizer', select: 'name email' },
    ]);
  } else {
    const sortField = SORTABLE_FIELDS.includes(sortBy) ? sortBy : 'date';
    // .lean() returns plain objects, so we can add registrationsCount later
    data = await Event.find(filter)
      .sort({ [sortField]: order })
      .skip(skip)
      .limit(limit)
      .populate('category', 'name description')
      .populate('organizer', 'name email')
      .lean();
  }

  await attachRegistrationCounts(data);

  const total = await Event.countDocuments(filter);

  res.status(200).json({
    success: true,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    data,
  });
});

// GET /api/events/:id  (public)
exports.getEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id)
    .populate('category', 'name description')
    .populate('organizer', 'name email')
    .lean();

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  await attachRegistrationCounts([event]);

  res.status(200).json({ success: true, data: event });
});

// POST /api/events  (admin only)
exports.createEvent = asyncHandler(async (req, res) => {
  // organizer is always the logged-in admin, never a client-supplied field
  const event = await Event.create({
    ...req.body,
    organizer: req.user._id,
  });

  await event.populate('category', 'name description');

  res.status(201).json({
    success: true,
    message: 'Event created successfully',
    data: event,
  });
});

// PATCH /api/events/:id  (admin only)
// only updates the fields that were actually sent in the request body
exports.updateEvent = asyncHandler(async (req, res) => {
  const allowedUpdates = ['title', 'description', 'category', 'date', 'city', 'venue', 'capacity'];
  const updates = {};
  for (const field of allowedUpdates) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid fields provided to update', 400);
  }

  const event = await Event.findByIdAndUpdate(req.params.id, updates, {
    new: true, // return the updated document
    runValidators: true, // apply schema validation on update too
  }).populate('category', 'name description');

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Event updated successfully',
    data: event,
  });
});

// DELETE /api/events/:id  (admin only)
exports.deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findByIdAndDelete(req.params.id);

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  // keep the database tidy: remove registrations and announcements too
  await Promise.all([
    Registration.deleteMany({ event: event._id }),
    Message.deleteMany({ event: event._id }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Event deleted successfully',
  });
});
