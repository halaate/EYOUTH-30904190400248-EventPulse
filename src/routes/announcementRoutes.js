/**
 * Announcement routes with request validation.
 * POST is admin-only; history is public.
 */
const router = require('express').Router();
const { body, param } = require('express-validator');
const announcementController = require('../controllers/announcementController');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');

const announcementRules = [
  body('eventId')
    .notEmpty().withMessage('Event id is required')
    .isMongoId().withMessage('Event id must be a valid id'),
  body('text').trim().notEmpty().withMessage('Announcement text is required'),
];

const historyRules = [
  param('eventId').isMongoId().withMessage('Invalid event id'),
];

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  announcementRules,
  validate,
  announcementController.createAnnouncement
);
router.get('/:eventId', historyRules, validate, announcementController.getAnnouncements);

module.exports = router;
