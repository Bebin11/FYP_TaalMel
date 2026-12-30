const { Pool } = require('pg');
const config = require('../config');

let pool;

function getPool() {
  if (!pool) {
    const ssl = config.databaseUrl.includes('neon.tech')
      ? { rejectUnauthorized: false }
      : false;
    pool = new Pool({ connectionString: config.databaseUrl, ssl });
    pool.on('error', (err) => console.error('[db] pool error:', err.message));
  }
  return pool;
}

module.exports = {
  query: (text, params) => getPool().query(text, params),
  getPool,
};
