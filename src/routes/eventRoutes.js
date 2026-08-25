const router = require('express').Router();
const { body, param } = require('express-validator');
const eventController = require('../controllers/eventController');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');


const createEventRules = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('category')
    .notEmpty().withMessage('Category is required')
    .isMongoId().withMessage('Category must be a valid category id'),
  body('date')
    .notEmpty().withMessage('Date is required')
    .isISO8601().withMessage('Date must be a valid date (e.g. 2026-12-01)'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('venue').trim().notEmpty().withMessage('Venue is required'),
  body('capacity')
    .notEmpty().withMessage('Capacity is required')
    .isFloat({ gt: 0 }).withMessage('Capacity must be a positive number'),
];

const updateEventRules = [
  param('id').isMongoId().withMessage('Invalid event id'),
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('category').optional().isMongoId().withMessage('Category must be a valid category id'),
  body('date').optional().isISO8601().withMessage('Date must be a valid date (e.g. 2026-12-01)'),
  body('city').optional().trim().notEmpty().withMessage('City cannot be empty'),
  body('venue').optional().trim().notEmpty().withMessage('Venue cannot be empty'),
  body('capacity').optional().isFloat({ gt: 0 }).withMessage('Capacity must be a positive number'),
];

router.get('/', eventController.listEvents);
router.get('/:id', eventController.getEvent);

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  createEventRules,
  validate,
  eventController.createEvent
);
router.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  updateEventRules,
  validate,
  eventController.updateEvent
);
router.delete('/:id', requireAuth, requireRole('admin'), eventController.deleteEvent);

module.exports = router;
