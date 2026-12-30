require('../config');
const { connectionString } = require('./connection');
const direct = process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL;
if (!direct) throw new Error('Missing database connection for migrations');
process.env.DATABASE_URL = connectionString(direct, true);
