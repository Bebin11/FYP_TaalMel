const { connectionString } = require('./connection');
const { Pool } = require('pg');
const config = require('../config');

let pool;

function getPool() {
  if (!pool) {
    pool = new Pool({ connectionString: connectionString(config.databaseUrl), max: 5, connectionTimeoutMillis: 10000 });
    pool.on('error', (err) => console.error('[db] pool error:', err.message));
  }
  return pool;
}

module.exports = {
  query: (text, params) => getPool().query(text, params),
  getPool,
};
