const app = require('../src/app');
const { connectDB } = require('../src/config/db');

module.exports = async (req, res) => {
  if (req.url === '/health') {
    try {
      await connectDB();
      return res.status(200).json({ status: 'ok', db: 'connected' });
    } catch (err) {
      return res.status(200).json({ status: 'ok', db: 'disconnected' });
    }
  }

  try {
    await connectDB();
  } catch (err) {
    console.error('DB connection failed:', err.message);
    return res.status(500).json({ success: false, message: 'Database connection failed' });
  }
  return app(req, res);
};