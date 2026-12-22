const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { resetAuthCache } = require('../src/config/betterAuth');

function setupTestDB() {
  let mongoServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterEach(async () => {
    const collections = await mongoose.connection.db.collections();
    for (const col of collections) {
      await col.deleteMany({});
    }
  });

  afterAll(async () => {
    await resetAuthCache();
    await mongoose.disconnect();
    await mongoServer.stop();
  });
}

module.exports = { setupTestDB };
