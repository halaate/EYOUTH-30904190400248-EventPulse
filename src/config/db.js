/**
 * Database connection helper.
 *
 * Keeps a single mongoose connection alive and reuses it.
 * The readyState check also makes this safe on serverless platforms
 * (like Vercel), where the same function may run again on a warm instance.
 */
const mongoose = require('mongoose');

async function connectDB(uri) {
  const connectionString = uri || process.env.MONGO_URI;

  if (!connectionString) {
    throw new Error('MONGO_URI is missing. Add it to your .env file.');
  }

  // Already connected (states 1 = connected, 2 = connecting) -> do nothing
  if (mongoose.connection.readyState >= 1) {
    return mongoose.connection;
  }

  await mongoose.connect(connectionString);
  console.log(`MongoDB connected -> ${mongoose.connection.name}`);
  return mongoose.connection;
}

module.exports = { connectDB };
