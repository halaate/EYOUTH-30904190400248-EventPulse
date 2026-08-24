/**
 * Registration routes with request validation.
 * All of them require authentication.
 */
const router = require('express').Router();
const { body, param } = require('express-validator');
const registrationController = require('../controllers/registrationController');
const requireAuth = require('../middleware/requireAuth');
const validate = require('../middleware/validate');

router.use(requireAuth); // every registration route needs a logged-in user

const createRegistrationRules = [
  body('eventId')
    .notEmpty().withMessage('Event id is required')
    .isMongoId().withMessage('Event id must be a valid id'),
];

const cancelRegistrationRules = [
  param('id').isMongoId().withMessage('Invalid registration id'),
];

router.post('/', createRegistrationRules, validate, registrationController.createRegistration);
router.get('/my', registrationController.myRegistrations);
router.delete(
  '/:id',
  cancelRegistrationRules,
  validate,
  registrationController.cancelRegistration
);

module.exports = router;
