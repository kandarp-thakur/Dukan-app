const mongoose = require('mongoose');

let cachedAuth = null;
let cachedDb = null;
let cachedClient = null;

function getAllowedOrigins() {
  const raw = process.env.CLIENT_URL || '';
  const origins = String(raw)
    .split(',')
    .map((v) => v.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return origins.length ? origins : ['http://localhost:5173'];
}

async function loadBetterAuthModules() {
  const [{ betterAuth }, { mongodbAdapter }, { toNodeHandler, fromNodeHeaders }, { bearer }, { MongoClient }] =
    await Promise.all([
      import('better-auth'),
      import('better-auth/adapters/mongodb'),
      import('better-auth/node'),
      import('better-auth/plugins'),
      import('mongodb'),
    ]);
  return { betterAuth, mongodbAdapter, toNodeHandler, fromNodeHeaders, bearer, MongoClient };
}

/**
 * Returns the singleton Better Auth instance bound to the active MongoDB database.
 * Uses the top-level `mongodb` driver (matching @better-auth/mongo-adapter's bson version)
 * and re-creates if the Mongoose Db instance changes (e.g. across test suites).
 */
async function getAuth() {
  const mongooseDb = mongoose.connection.db;
  if (!mongooseDb) {
    throw new Error('MongoDB connection is not ready for Better Auth');
  }
  if (cachedAuth && cachedDb === mongooseDb) {
    return cachedAuth;
  }

  const { betterAuth, mongodbAdapter, bearer, MongoClient } = await loadBetterAuthModules();

  if (cachedClient) {
    await cachedClient.close().catch(() => {});
    cachedClient = null;
  }

  const uri = mongoose.connection._connectionString || process.env.MONGO_URI;
  const client = new MongoClient(uri);
  await client.connect();
  cachedClient = client;
  const db = client.db(mongooseDb.databaseName);

  cachedAuth = betterAuth({
    database: mongodbAdapter(db, {
      usePlural: false,
    }),
    secret:
      process.env.BETTER_AUTH_SECRET ||
      process.env.JWT_ACCESS_SECRET ||
      'dev-better-auth-secret-change-in-production-32chars',
    baseURL: process.env.BETTER_AUTH_URL || `http://localhost:${process.env.PORT || 5000}`,
    basePath: '/api/auth',
    trustedOrigins: getAllowedOrigins(),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    user: {
      additionalFields: {
        role: {
          type: 'string',
          required: false,
          defaultValue: 'staff',
          input: false,
        },
        businessId: {
          type: 'string',
          required: false,
          defaultValue: '',
          input: false,
        },
      },
    },
    plugins: [bearer()],
  });
  cachedDb = mongooseDb;
  return cachedAuth;
}

async function getNodeHandlers() {
  const { toNodeHandler, fromNodeHeaders } = await loadBetterAuthModules();
  return { toNodeHandler, fromNodeHeaders };
}

async function resetAuthCache() {
  cachedAuth = null;
  cachedDb = null;
  if (cachedClient) {
    await cachedClient.close().catch(() => {});
    cachedClient = null;
  }
}

module.exports = { getAuth, getNodeHandlers, resetAuthCache };
