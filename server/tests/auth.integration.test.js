const request = require('supertest');
const db = require('../src/db');
const app = require('../src/app');
const { generateToken, hashToken } = require('../src/utils/crypto');

let connected = false;

beforeAll(async () => {
  try {
    await db.query('SELECT 1');
    connected = true;
  } catch {
    console.warn('⚠ Skipping auth integration tests — no database connection');
  }
});

afterAll(async () => {
  if (connected) await db.getPool().end();
});

describe('Auth Registration & Verification (PostgreSQL integration)', () => {
  const email = 'integration.reg@example.com';

  afterEach(async () => {
    if (connected) {
      await db.query('DELETE FROM users WHERE LOWER(email) = $1', [email]);
    }
  });

  it('registers user, verifies email once, and rejects token reuse or expiry', async () => {
    if (!connected) return;

    const reg = await request(app).post('/api/auth/register').send({
      email,
      password: 'Password123',
      displayName: 'Integration User',
      roles: ['musician', 'organiser'],
    });
    expect(reg.status).toBe(201);

    const { rows: users } = await db.query('SELECT id, email_verified_at FROM users WHERE email = $1', [email]);
    expect(users).toHaveLength(1);
    expect(users[0].email_verified_at).toBeNull();

    const { rows: roles } = await db.query(
      'SELECT role, status FROM user_roles WHERE user_id = $1 ORDER BY role',
      [users[0].id]
    );
    expect(roles).toEqual([
      { role: 'musician', status: 'active' },
      { role: 'organiser', status: 'pending' },
    ]);

    // Insert a known token to test verification + single-use + expiry
    const token = generateToken();
    await db.query(
      `INSERT INTO email_verification_tokens (token_hash, user_id, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '1 hour')`,
      [hashToken(token), users[0].id]
    );

    const verify1 = await request(app).get(`/api/auth/verify-email?token=${token}`);
    expect(verify1.status).toBe(200);

    const verify2 = await request(app).get(`/api/auth/verify-email?token=${token}`);
    expect(verify2.status).toBe(400);

    const expiredToken = generateToken();
    await db.query(
      `INSERT INTO email_verification_tokens (token_hash, user_id, expires_at)
       VALUES ($1, $2, NOW() - INTERVAL '1 hour')`,
      [hashToken(expiredToken), users[0].id]
    );

    const verifyExpired = await request(app).get(`/api/auth/verify-email?token=${expiredToken}`);
    expect(verifyExpired.status).toBe(400);
  });
});
