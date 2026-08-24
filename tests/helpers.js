/**
 * Shared helpers for the test suite.
 *
 * Tests use their own database (eventpulse_test) so the real
 * seeded data in eventpulse is never touched. Set TEST_MONGO_URI
 * in .env to point somewhere else if needed.
 */
require('dotenv').config();

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-jest';

const mongoose = require('mongoose');
const User = require('../src/models/User');
const Category = require('../src/models/Category');
const Event = require('../src/models/Event');
const Registration = require('../src/models/Registration');
const generateToken = require('../src/utils/generateToken');

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/eventpulse_test';

async function connectTestDB() {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(TEST_MONGO_URI);
  }
}

// remove every document between tests, so each test starts clean
async function clearDB() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

async function closeDB() {
  await mongoose.disconnect();
}

// ---------------------------------------------------------------------------
// factories - quick ways to create the data a test needs.
// Emails and category names get a unique suffix so calling a factory
// twice (even inside one test) can never collide on unique indexes.
// ---------------------------------------------------------------------------

let factoryCounter = 0;
const unique = (prefix) => `${prefix}-${Date.now()}-${++factoryCounter}`;

function createAttendee(email) {
  return User.create({
    name: 'Test Attendee',
    email: email || `${unique('attendee')}@test.com`,
    password: 'Password123',
  });
}

function createAdmin(email) {
  return User.create({
    name: 'Test Admin',
    email: email || `${unique('admin')}@test.com`,
    password: 'Password123',
    role: 'admin',
  });
}

function createCategory(name) {
  return Category.create({ name: name || unique('TestCategory'), description: 'Category used by tests' });
}

const day = 24 * 60 * 60 * 1000;

async function createEvent(overrides = {}) {
  const admin = overrides.organizer || (await createAdmin());
  const category = overrides.category || (await createCategory());

  return Event.create({
    title: overrides.title || 'Test Event',
    description: overrides.description || 'An event created by the test suite',
    category,
    date: overrides.date || new Date(Date.now() + 7 * day),
    city: overrides.city || 'Cairo',
    venue: overrides.venue || 'Test Hall',
    capacity: overrides.capacity !== undefined ? overrides.capacity : 10,
    organizer: admin._id,
  });
}

function authHeader(user) {
  return { Authorization: `Bearer ${generateToken(user)}` };
}

module.exports = {
  connectTestDB,
  clearDB,
  closeDB,
  createAttendee,
  createAdmin,
  createCategory,
  createEvent,
  authHeader,
};
