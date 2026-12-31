const Pitch = require('../models/Pitch');
const Business = require('../models/Business');

function toPublicPitch(pitch) {
  const obj = pitch.toObject ? pitch.toObject() : pitch;
  const totalPledged = (obj.fundings || [])
    .filter((f) => f.status !== 'declined')
    .reduce((sum, f) => sum + (f.amount || 0), 0);

  return {
    _id: obj._id,
    businessId: obj.businessId,
    authorName: obj.authorName,
    businessName: obj.businessName,
    title: obj.title,
    tagline: obj.tagline,
    problem: obj.problem,
    solution: obj.solution,
    askAmount: obj.askAmount,
    equityOffered: obj.equityOffered,
    stage: obj.stage,
    status: obj.status,
    repliesCount: (obj.replies || []).length,
    meetingsCount: (obj.meetings || []).length,
    fundingsCount: (obj.fundings || []).length,
    totalPledged,
    replies: (obj.replies || []).map((r) => ({
      _id: r._id,
      name: r.name,
      message: r.message,
      createdAt: r.createdAt,
    })),
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

exports.listPublicPitches = async (req, res) => {
  const filter = {};
  if (req.query.stage && ['idea', 'mvp', 'early-revenue', 'growth'].includes(req.query.stage)) {
    filter.stage = req.query.stage;
  }
  if (req.query.status && ['open', 'funded', 'closed'].includes(req.query.status)) {
    filter.status = req.query.status;
  }
  const pitches = await Pitch.find(filter).sort({ createdAt: -1 });
  return res.json({
    success: true,
    message: 'OK',
    data: { pitches: pitches.map(toPublicPitch) },
  });
};

exports.getPublicPitch = async (req, res) => {
  const pitch = await Pitch.findById(req.params.id);
  if (!pitch) {
    return res.status(404).json({ success: false, message: 'Pitch not found' });
  }
  return res.json({
    success: true,
    message: 'OK',
    data: { pitch: toPublicPitch(pitch) },
  });
};

exports.addReply = async (req, res) => {
  const pitch = await Pitch.findById(req.params.id);
  if (!pitch) {
    return res.status(404).json({ success: false, message: 'Pitch not found' });
  }
  const { name, email, message } = req.body;
  pitch.replies.push({
    name,
    email: email || '',
    message,
    authorId: req.user?.id || '',
  });
  await pitch.save();
  const reply = pitch.replies[pitch.replies.length - 1];
  return res.status(201).json({
    success: true,
    message: 'Reply posted',
    data: {
      reply: {
        _id: reply._id,
        name: reply.name,
        message: reply.message,
        createdAt: reply.createdAt,
      },
      pitch: toPublicPitch(pitch),
    },
  });
};

exports.requestMeeting = async (req, res) => {
  const pitch = await Pitch.findById(req.params.id);
  if (!pitch) {
    return res.status(404).json({ success: false, message: 'Pitch not found' });
  }
  if (pitch.status === 'closed') {
    return res.status(400).json({ success: false, message: 'This pitch is closed' });
  }
  const { name, email, proposedDate, note } = req.body;
  pitch.meetings.push({
    name,
    email,
    proposedDate,
    note: note || '',
  });
  await pitch.save();
  return res.status(201).json({
    success: true,
    message: 'Meeting request submitted',
    data: { pitch: toPublicPitch(pitch) },
  });
};

exports.pledgeFunding = async (req, res) => {
  const pitch = await Pitch.findById(req.params.id);
  if (!pitch) {
    return res.status(404).json({ success: false, message: 'Pitch not found' });
  }
  if (pitch.status === 'closed') {
    return res.status(400).json({ success: false, message: 'This pitch is closed' });
  }
  const { investorName, investorEmail, amount, equityRequested, note } = req.body;
  pitch.fundings.push({
    investorName,
    investorEmail,
    amount,
    equityRequested: equityRequested || '',
    note: note || '',
  });
  await pitch.save();
  return res.status(201).json({
    success: true,
    message: 'Funding pledge submitted',
    data: { pitch: toPublicPitch(pitch) },
  });
};

exports.listMyPitches = async (req, res) => {
  const pitches = await Pitch.find({ businessId: req.businessId }).sort({ createdAt: -1 });
  return res.json({ success: true, message: 'OK', data: { pitches } });
};

exports.createPitch = async (req, res) => {
  const business = await Business.findById(req.businessId);
  const { title, tagline, problem, solution, askAmount, equityOffered, stage } = req.body;
  const pitch = await Pitch.create({
    businessId: req.businessId,
    authorId: req.user.id,
    authorName: req.user.name,
    businessName: business?.name || 'Business',
    title,
    tagline: tagline || '',
    problem: problem || '',
    solution: solution || '',
    askAmount: askAmount ?? 0,
    equityOffered: equityOffered || '',
    stage: stage || 'idea',
  });
  return res.status(201).json({ success: true, message: 'Pitch published', data: { pitch } });
};

exports.updatePitch = async (req, res) => {
  const allowed = ['title', 'tagline', 'problem', 'solution', 'askAmount', 'equityOffered', 'stage', 'status'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates[key] = req.body[key];
    }
  }
  const pitch = await Pitch.findOneAndUpdate(
    { _id: req.params.id, businessId: req.businessId },
    updates,
    { new: true, runValidators: true }
  );
  if (!pitch) {
    return res.status(404).json({ success: false, message: 'Pitch not found' });
  }
  return res.json({ success: true, message: 'Pitch updated', data: { pitch } });
};

exports.deletePitch = async (req, res) => {
  const pitch = await Pitch.findOneAndDelete({
    _id: req.params.id,
    businessId: req.businessId,
  });
  if (!pitch) {
    return res.status(404).json({ success: false, message: 'Pitch not found' });
  }
  return res.json({ success: true, message: 'Pitch deleted', data: null });
};

exports.updateMeetingStatus = async (req, res) => {
  const pitch = await Pitch.findOne({ _id: req.params.id, businessId: req.businessId });
  if (!pitch) {
    return res.status(404).json({ success: false, message: 'Pitch not found' });
  }
  const meeting = pitch.meetings.id(req.params.meetingId);
  if (!meeting) {
    return res.status(404).json({ success: false, message: 'Meeting request not found' });
  }
  meeting.status = req.body.status;
  await pitch.save();
  return res.json({ success: true, message: 'Meeting status updated', data: { pitch } });
};

exports.updateFundingStatus = async (req, res) => {
  const pitch = await Pitch.findOne({ _id: req.params.id, businessId: req.businessId });
  if (!pitch) {
    return res.status(404).json({ success: false, message: 'Pitch not found' });
  }
  const funding = pitch.fundings.id(req.params.fundingId);
  if (!funding) {
    return res.status(404).json({ success: false, message: 'Funding pledge not found' });
  }
  funding.status = req.body.status;
  await pitch.save();
  return res.json({ success: true, message: 'Funding status updated', data: { pitch } });
};
