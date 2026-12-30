const { URL } = require('node:url');

function connectionString(value, direct = false) {
  if (!value) return value;
  const url = new URL(value);
  if (!url.hostname.endsWith('.neon.tech')) return value;
  if (direct && url.hostname.split('.')[0].endsWith('-pooler')) {
    throw new Error('Set DIRECT_DATABASE_URL to the direct Neon endpoint for migrations');
  }
  for (const key of ['ssl', 'sslcert', 'sslkey', 'sslrootcert', 'uselibpqcompat']) {
    url.searchParams.delete(key);
  }
  url.searchParams.set('sslmode', 'verify-full');
  return url.href;
}
module.exports = { connectionString };
