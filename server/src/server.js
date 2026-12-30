const app = require('./app');
const config = require('./config');

const server = app.listen(config.port, process.env.RENDER === 'true' ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`[server] :${config.port} (${config.nodeEnv})`);
});

function shutdown(signal) {
  console.log(`[server] ${signal} — closing`);
  server.close(() => process.exit(0));
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
