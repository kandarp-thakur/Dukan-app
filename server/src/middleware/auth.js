const { getAuth, getNodeHandlers } = require('../config/betterAuth');

exports.authenticate = async (req, res, next) => {
  const [auth, { fromNodeHeaders }] = await Promise.all([getAuth(), getNodeHandlers()]);
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
  if (!session || !session.user) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  req.user = {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: session.user.role || 'staff',
    businessId: session.user.businessId || '',
  };
  req.authSession = session.session;
  next();
};

exports.tenantScope = (req, res, next) => {
  if (!req.user || !req.user.businessId) {
    return res.status(403).json({ success: false, message: 'No business context' });
  }
  req.businessId = req.user.businessId;
  next();
};

exports.requireRole = (role) => (req, res, next) => {
  if (!req.user || req.user.role !== role) {
    return res.status(403).json({ success: false, message: 'Insufficient permissions' });
  }
  next();
};
