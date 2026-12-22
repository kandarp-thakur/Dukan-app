const mongoose = require('mongoose');
const { getAuth } = require('../config/betterAuth');

function formatUserDoc(doc) {
  return {
    id: doc.id || doc._id.toString(),
    name: doc.name,
    email: doc.email,
    role: doc.role || 'staff',
    businessId: doc.businessId || '',
    createdAt: doc.createdAt,
  };
}

function buildIdFilter(id) {
  const filters = [{ id }];
  if (mongoose.Types.ObjectId.isValid(id)) {
    filters.push({ _id: new mongoose.Types.ObjectId(id) });
  }
  return { $or: filters };
}

exports.listUsers = async (req, res) => {
  const docs = await mongoose.connection.db
    .collection('user')
    .find({ businessId: req.businessId })
    .sort({ createdAt: 1 })
    .toArray();
  return res.json({ success: true, message: 'OK', data: { users: docs.map(formatUserDoc) } });
};

exports.createUser = async (req, res) => {
  const { name, email, password, role } = req.body;
  const normalizedEmail = email.toLowerCase().trim();
  const db = mongoose.connection.db;

  const existing = await db.collection('user').findOne({ email: normalizedEmail });
  if (existing) {
    return res.status(409).json({ success: false, message: 'Email already registered' });
  }

  const auth = await getAuth();
  const authResponse = await auth.api.signUpEmail({
    body: { name, email: normalizedEmail, password },
    asResponse: true,
  });

  if (!authResponse.ok) {
    const errBody = await authResponse.json().catch(() => ({}));
    return res.status(400).json({
      success: false,
      message: errBody.message || 'Could not create user',
    });
  }

  const assignedRole = role || 'staff';
  await db.collection('user').updateOne(
    { email: normalizedEmail },
    { $set: { role: assignedRole, businessId: req.businessId } }
  );

  const created = await db.collection('user').findOne({ email: normalizedEmail });
  return res.status(201).json({
    success: true,
    message: 'User created',
    data: { user: formatUserDoc(created) },
  });
};

exports.updateUserRole = async (req, res) => {
  const { role } = req.body;
  if (!['owner', 'staff'].includes(role)) {
    return res.status(400).json({ success: false, message: 'Role must be owner or staff' });
  }
  const db = mongoose.connection.db;
  const filter = { $and: [buildIdFilter(req.params.id), { businessId: req.businessId }] };
  const user = await db.collection('user').findOne(filter);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  const userId = user.id || user._id.toString();
  if (userId === req.user.id && role !== 'owner') {
    return res.status(400).json({ success: false, message: 'You cannot demote yourself' });
  }
  await db.collection('user').updateOne({ _id: user._id }, { $set: { role } });
  const updated = await db.collection('user').findOne({ _id: user._id });
  return res.json({ success: true, message: 'Role updated', data: { user: formatUserDoc(updated) } });
};

exports.deleteUser = async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ success: false, message: 'You cannot delete yourself' });
  }
  const db = mongoose.connection.db;
  const filter = { $and: [buildIdFilter(req.params.id), { businessId: req.businessId }] };
  const user = await db.collection('user').findOne(filter);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }
  const userId = user.id || user._id.toString();
  await Promise.all([
    db.collection('user').deleteOne({ _id: user._id }),
    db.collection('session').deleteMany({ userId }),
    db.collection('account').deleteMany({ userId }),
  ]);
  return res.json({ success: true, message: 'User deleted', data: null });
};
