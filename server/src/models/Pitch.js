const mongoose = require('mongoose');

const replySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, trim: true, lowercase: true, default: '' },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    authorId: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const meetingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true },
    proposedDate: { type: Date, required: true },
    note: { type: String, trim: true, maxlength: 1000, default: '' },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'declined'],
      default: 'pending',
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const fundingSchema = new mongoose.Schema(
  {
    investorName: { type: String, required: true, trim: true, maxlength: 100 },
    investorEmail: { type: String, required: true, trim: true, lowercase: true },
    amount: { type: Number, required: true, min: 1 },
    equityRequested: { type: String, trim: true, maxlength: 60, default: '' },
    note: { type: String, trim: true, maxlength: 1000, default: '' },
    status: {
      type: String,
      enum: ['pledged', 'accepted', 'declined'],
      default: 'pledged',
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const pitchSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    authorId: { type: String, required: true },
    authorName: { type: String, required: true, trim: true },
    businessName: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    tagline: { type: String, trim: true, maxlength: 240, default: '' },
    problem: { type: String, trim: true, maxlength: 2000, default: '' },
    solution: { type: String, trim: true, maxlength: 2000, default: '' },
    askAmount: { type: Number, min: 0, default: 0 },
    equityOffered: { type: String, trim: true, maxlength: 60, default: '' },
    stage: {
      type: String,
      enum: ['idea', 'mvp', 'early-revenue', 'growth'],
      default: 'idea',
    },
    status: {
      type: String,
      enum: ['open', 'funded', 'closed'],
      default: 'open',
    },
    replies: { type: [replySchema], default: [] },
    meetings: { type: [meetingSchema], default: [] },
    fundings: { type: [fundingSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Pitch', pitchSchema);
