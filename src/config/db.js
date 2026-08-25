const mongoose = require('mongoose');

async function connectDB(uri) {
  const connectionString = uri || process.env.MONGO_URI;

  if (!connectionString) {
    throw new Error('MONGO_URI is missing. Add it to your .env file.');
  }

  
  if (mongoose.connection.readyState >= 1) {
    return mongoose.connection;
  }

  await mongoose.connect(connectionString);
  console.log(`MongoDB connected -> ${mongoose.connection.name}`);
  return mongoose.connection;
}

module.exports = { connectDB };
