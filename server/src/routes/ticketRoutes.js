const express = require('express');
const { body, param, query } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');
const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicketStatus,
} = require('../controllers/ticketController');

const router = express.Router();
const PRIORITIES = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['open', 'in_progress', 'resolved'];

router.use(protect);


router.post(
  '/',
  authorize('employee'),
  [
    body('title').isString().withMessage('Title is required').bail()
      .trim().notEmpty().withMessage('Title is required')
      .isLength({ max: 120 }).withMessage('Title must be 120 characters or less'),
    body('description').isString().withMessage('Description is required').bail()
      .trim().notEmpty().withMessage('Description is required'),
    body('priority').isIn(PRIORITIES)
      .withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}`),
    validateRequest,
  ],
  createTicket
);


router.get(
  '/',
  [
    query('status').optional().isIn(STATUSES).withMessage('Invalid status'),
    query('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority'),
    query('search').optional().isString().withMessage('Invalid search'),
    validateRequest,
  ],
  getTickets
);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid ticket id'), validateRequest],
  getTicketById
);

router.patch(
  '/:id/status',
  authorize('agent'),
  [
    param('id').isMongoId().withMessage('Invalid ticket id'),
    body('status').isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
    body('resolutionNotes').optional().isString().withMessage('Resolution notes must be text'),
    validateRequest,
  ],
  updateTicketStatus
);
module.exports = router;