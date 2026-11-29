const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config');
const { errorHandler } = require('./middleware/errorHandler');
const { requestLogger } = require('./middleware/requestLogger');
const healthRouter = require('./routes/health');

const app = express();

// Security headers
app.use(helmet());

// CORS — only allow the client origin
app.use(cors({
  origin: config.clientUrl,
  credentials: true,
}));

// Body parsing with size limits
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: false, limit: '16kb' }));

// Request logging
app.use(requestLogger);

// Routes
app.use('/api/health', healthRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Centralised error handler
app.use(errorHandler);

module.exports = app;
