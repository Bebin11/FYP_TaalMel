const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const config = require('./config');
const { errorHandler } = require('./middleware/errorHandler');
const { requestLogger } = require('./middleware/requestLogger');
const healthRouter = require('./routes/health');
const authRouter = require('./routes/auth');
const { requireAuth, requireRole } = require('./middleware/auth');

const app = express();

app.use(helmet());
app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: false, limit: '16kb' }));
app.use(requestLogger);

app.use('/api/health', healthRouter);
if (config.nodeEnv === 'production') {
  app.post('/api/auth/register', (_req, res) => {
    res.status(503).json({ error: 'Registration requires an email delivery service.' });
  });
}
app.use('/api/auth', authRouter);

if (config.nodeEnv === 'test') {
  app.get('/api/test/musician', requireAuth, requireRole('musician'), (req, res) => {
    res.json({ ok: true, role: 'musician' });
  });
  app.get('/api/test/venue-owner', requireAuth, requireRole('venue_owner'), (req, res) => {
    res.json({ ok: true, role: 'venue_owner' });
  });
}

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorHandler);

module.exports = app;
