const { connectionString } = require('../src/db/connection');
it('enforces verified TLS on Neon and requires direct migrations', () => {
  const url = 'postgres://ep-example-pooler.eu.neon.tech/app?sslmode=disable';
  expect(connectionString(url)).toContain('sslmode=verify-full');
  expect(() => connectionString(url, true)).toThrow('DIRECT_DATABASE_URL');
  expect(connectionString(url.replace('-pooler',''), true)).toContain('sslmode=verify-full');
  expect(connectionString('postgres:///local')).toBe('postgres:///local');
});
