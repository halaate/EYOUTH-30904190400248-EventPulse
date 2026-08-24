/**
 * Serverless entry point used by Vercel.
 *
 * Vercel imports this file for every request, so we simply export the
 * Express app. The MongoDB connection in src/config/db.js is reused
 * across warm invocations (it checks mongoose.connection.readyState).
 *
 * Note: Socket.io needs a persistent connection, which serverless
 * functions do not provide - real-time features work when running
 * the normal server locally (npm run dev) or on any host that keeps
 * the process alive. On Vercel, announcement history is still fully
 * available through GET /api/announcements/:eventId.
 */
const app = require('../src/app');

module.exports = app;
