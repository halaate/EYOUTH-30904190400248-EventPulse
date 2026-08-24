/**
 * Entry point: loads env vars, connects to MongoDB,
 * wraps the Express app in an HTTP server (needed by Socket.io)
 * and starts listening.
 */
require('dotenv').config();

const http = require('http');
const app = require('./app');
const { connectDB } = require('./config/db');
const { initSocket } = require('./config/socket');

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();

  const server = http.createServer(app);
  // attach Socket.io to the same HTTP server (shares the port with Express)
  initSocket(server);

  server.listen(PORT, () => {
    console.log('==========================================');
    console.log('  EYOUTH-30904190400248-EventPulse API');
    console.log(`  Listening on http://localhost:${PORT}`);
    console.log('==========================================');
  });
}

start().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
