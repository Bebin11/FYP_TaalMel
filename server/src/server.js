const app = require('./app');
const config = require('./config');

const server = app.listen(config.port, () => {
  console.log(`[server] running on port ${config.port} in ${config.nodeEnv} mode`);
});

// Graceful shutdown
const shutdown = (signal) => {
  console.log(`[server] ${signal} received — shutting down`);
  server.close(() => {
    console.log('[server] closed');
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
