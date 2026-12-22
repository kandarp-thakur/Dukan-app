const mongoose = require('mongoose');
const Business = require('../models/Business');
const { getAuth, getNodeHandlers } = require('../config/betterAuth');

function forwardSetCookies(authResponse, res) {
  const cookies = authResponse?.headers?.getSetCookie?.() || [];
  if (cookies.length > 0) {
    res.setHeader('Set-Cookie', cookies);
  }
}

function formatUser(user, overrides = {}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: overrides.role ?? user.role ?? 'staff',
    businessId: overrides.businessId ?? user.businessId ?? '',
  };
}

exports.register = async (req, res) => {
  const { businessName, name, email, password } = req.body;
  const normalizedEmail = (email || '').toLowerCase().trim();
  const db = mongoose.connection.db;

  const existing = await db.collection('user').findOne({ email: normalizedEmail });
  if (existing) {
    return res.status(409).json({ success: false, message: 'Email already registered' });
  }

  const business = await Business.create({ name: businessName });
  const auth = await getAuth();

  let authResponse;
  try {
    authResponse = await auth.api.signUpEmail({
      body: { name, email: normalizedEmail, password },
      asResponse: true,
    });
  } catch (err) {
    await Business.deleteOne({ _id: business._id });
    throw err;
  }

  if (!authResponse.ok) {
    await Business.deleteOne({ _id: business._id });
    const errBody = await authResponse.json().catch(() => ({}));
    const status = authResponse.status === 422 ? 409 : authResponse.status || 400;
    return res.status(status).json({
      success: false,
      message: errBody.message || 'Registration failed',
    });
  }

  const body = await authResponse.json();
  const businessId = business._id.toString();

  // Attach tenant & owner role to the Better Auth user record.
  await db.collection('user').updateOne(
    { email: normalizedEmail },
    { $set: { role: 'owner', businessId } }
  );

  forwardSetCookies(authResponse, res);

  return res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: {
      accessToken: body.token,
      user: formatUser(body.user, { role: 'owner', businessId }),
      business: business.toJSON(),
    },
  });
};

exports.login = async (req, res) => {
  const normalizedEmail = (req.body.email || '').toLowerCase().trim();
  const password = req.body.password || '';
  const auth = await getAuth();

  const authResponse = await auth.api.signInEmail({
    body: { email: normalizedEmail, password },
    asResponse: true,
  });

  if (!authResponse.ok) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const body = await authResponse.json();
  const userDoc = await mongoose.connection.db
    .collection('user')
    .findOne({ email: normalizedEmail });

  const businessId = userDoc?.businessId || '';
  const role = userDoc?.role || 'staff';
  const business = businessId ? await Business.findById(businessId) : null;

  forwardSetCookies(authResponse, res);

  return res.json({
    success: true,
    message: 'Login successful',
    data: {
      accessToken: body.token,
      user: formatUser(body.user, { role, businessId }),
      business: business ? business.toJSON() : null,
    },
  });
};

exports.refresh = async (req, res) => {
  const [auth, { fromNodeHeaders }] = await Promise.all([getAuth(), getNodeHandlers()]);
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
  if (!session || !session.session?.token) {
    return res.status(401).json({ success: false, message: 'No refresh token' });
  }
  return res.json({
    success: true,
    message: 'Token refreshed',
    data: { accessToken: session.session.token },
  });
};

exports.logout = async (req, res) => {
  const [auth, { fromNodeHeaders }] = await Promise.all([getAuth(), getNodeHandlers()]);
  try {
    const authResponse = await auth.api.signOut({
      headers: fromNodeHeaders(req.headers),
      asResponse: true,
    });
    forwardSetCookies(authResponse, res);
  } catch {
    // Session already absent or invalid
  }
  return res.json({ success: true, message: 'Logged out', data: null });
};

exports.me = async (req, res) => {
  const business = req.user.businessId ? await Business.findById(req.user.businessId) : null;
  if (!business) {
    return res.status(404).json({ success: false, message: 'Account not found' });
  }
  return res.json({
    success: true,
    message: 'OK',
    data: { user: req.user, business: business.toJSON() },
  });
};
