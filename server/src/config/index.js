const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const REQUIRED_ENV_VARS = ['NODE_ENV', 'PORT', 'CLIENT_URL'];

function validateEnv(env = process.env) {
  const missing = REQUIRED_ENV_VARS.filter((key) => !env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(', ')}`);
  }
}

const nodeEnv = process.env.NODE_ENV || 'development';

// Fail fast if required vars are missing in non-test environments when explicitly running server
if (nodeEnv === 'production') {
  validateEnv();
}

const config = {
  nodeEnv,
  port: parseInt(process.env.PORT, 10) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  validateEnv,
};

module.exports = config;
