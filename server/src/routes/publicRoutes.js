const express = require('express');
const { body } = require('express-validator');
const invoiceController = require('../controllers/invoiceController');
const pitchController = require('../controllers/pitchController');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Unauthenticated by design: the share token is the authorization.
router.get('/invoices/:token', invoiceController.getPublicInvoice);

// Public Pitch Deck: anyone can view pitches, reply, request a meeting, or pledge funding.
router.get('/pitches', pitchController.listPublicPitches);
router.get('/pitches/:id', pitchController.getPublicPitch);

router.post(
  '/pitches/:id/replies',
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid email'),
  body('message').trim().notEmpty().withMessage('Message is required').isLength({ max: 2000 }),
  validate,
  pitchController.addReply
);

router.post(
  '/pitches/:id/meetings',
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').isEmail().withMessage('Valid email is required'),
  body('proposedDate').isISO8601().withMessage('Valid proposed date/time is required'),
  body('note').optional({ values: 'falsy' }).trim().isLength({ max: 1000 }),
  validate,
  pitchController.requestMeeting
);

router.post(
  '/pitches/:id/fundings',
  body('investorName').trim().notEmpty().withMessage('Investor name is required').isLength({ max: 100 }),
  body('investorEmail').isEmail().withMessage('Valid email is required'),
  body('amount').isFloat({ gt: 0 }).withMessage('Funding amount must be greater than 0'),
  body('equityRequested').optional({ values: 'falsy' }).trim().isLength({ max: 60 }),
  body('note').optional({ values: 'falsy' }).trim().isLength({ max: 1000 }),
  validate,
  pitchController.pledgeFunding
);

module.exports = router;
