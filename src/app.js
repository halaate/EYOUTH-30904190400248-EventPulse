/**
 * Express application (without the HTTP server).
 *
 * server.js wraps this app in an HTTP server so Socket.io can attach.
 * Keeping the app separate also lets tests import it with Supertest
 * without opening a real port.
 */
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');

const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const registrationRoutes = require('./routes/registrationRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const errorHandler = require('./middleware/errorHandler');
const AppError = require('./utils/AppError');
const swaggerDocs = require('./docs/swagger');

const app = express();

// basic middleware
app.use(cors());
app.use(express.json());

// routes
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to EventPulse API',
    docs: '/api-docs',
    health: '/health',
  });
});

// health check for monitoring / deployment platforms
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// interactive API documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/announcements', announcementRoutes);

// 404 for unknown routes -> forwarded to the error handler below
app.use((req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
});

// central error handler - must stay last
app.use(errorHandler);

module.exports = app;
