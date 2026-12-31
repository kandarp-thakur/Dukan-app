const express = require('express');
const { body } = require('express-validator');
const pitchController = require('../controllers/pitchController');
const { authenticate, tenantScope, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.get('/mine', authenticate, tenantScope, pitchController.listMyPitches);

router.post(
  '/',
  authenticate,
  tenantScope,
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 160 }),
  body('tagline').optional({ values: 'falsy' }).trim().isLength({ max: 240 }),
  body('problem').optional({ values: 'falsy' }).trim().isLength({ max: 2000 }),
  body('solution').optional({ values: 'falsy' }).trim().isLength({ max: 2000 }),
  body('askAmount').optional().isNumeric().withMessage('Ask amount must be a number'),
  body('equityOffered').optional({ values: 'falsy' }).trim().isLength({ max: 60 }),
  body('stage')
    .optional()
    .isIn(['idea', 'mvp', 'early-revenue', 'growth'])
    .withMessage('Invalid stage'),
  validate,
  pitchController.createPitch
);

router.patch(
  '/:id',
  authenticate,
  tenantScope,
  body('title').optional().trim().notEmpty().isLength({ max: 160 }),
  body('tagline').optional().trim().isLength({ max: 240 }),
  body('problem').optional().trim().isLength({ max: 2000 }),
  body('solution').optional().trim().isLength({ max: 2000 }),
  body('askAmount').optional().isNumeric(),
  body('equityOffered').optional().trim().isLength({ max: 60 }),
  body('stage').optional().isIn(['idea', 'mvp', 'early-revenue', 'growth']),
  body('status').optional().isIn(['open', 'funded', 'closed']),
  validate,
  pitchController.updatePitch
);

router.delete('/:id', authenticate, tenantScope, requireRole('owner'), pitchController.deletePitch);

router.patch(
  '/:id/meetings/:meetingId',
  authenticate,
  tenantScope,
  body('status').isIn(['pending', 'confirmed', 'declined']).withMessage('Invalid meeting status'),
  validate,
  pitchController.updateMeetingStatus
);

router.patch(
  '/:id/fundings/:fundingId',
  authenticate,
  tenantScope,
  body('status').isIn(['pledged', 'accepted', 'declined']).withMessage('Invalid funding status'),
  validate,
  pitchController.updateFundingStatus
);

module.exports = router;
