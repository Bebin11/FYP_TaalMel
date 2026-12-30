const request = require('supertest');
const db = require('../src/db');
const { hashPassword } = require('../src/utils/crypto');

jest.mock('../src/db', () => ({
  query: jest.fn(),
  getPool: () => ({ connect: jest.fn(), end: jest.fn() }),
}));

const app = require('../src/app');

describe('Auth Login, Logout, and Sessions (unit)', () => {
  let validHash;

  beforeAll(async () => {
    validHash = await hashPassword('Password123');
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('logs in verified user, sets httpOnly cookie, and returns csrfToken', async () => {
    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            id: 'u-1',
            email: 'bebin@example.com',
            display_name: 'Bebin',
            password_hash: validHash,
            email_verified_at: new Date().toISOString(),
            status: 'active',
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] }) // INSERT session
      .mockResolvedValueOnce({ rows: [{ role: 'musician', status: 'active' }] });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bebin@example.com', password: 'Password123' });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('bebin@example.com');
    expect(res.body.csrfToken).toHaveLength(64);

    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies[0]).toMatch(/taalmel_sid=/);
    expect(cookies[0]).toMatch(/HttpOnly/i);
    expect(cookies[0]).toMatch(/SameSite=Lax/i);
  });

  it('rejects wrong password with generic 401', async () => {
    db.query.mockResolvedValueOnce({
      rows: [
        {
          id: 'u-1',
          email: 'bebin@example.com',
          password_hash: validHash,
          email_verified_at: new Date().toISOString(),
          status: 'active',
        },
      ],
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bebin@example.com', password: 'WrongPassword1' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('blocks login when email is not verified', async () => {
    db.query.mockResolvedValueOnce({
      rows: [
        {
          id: 'u-1',
          email: 'bebin@example.com',
          password_hash: validHash,
          email_verified_at: null,
          status: 'active',
        },
      ],
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bebin@example.com', password: 'Password123' });

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/verify your email/i);
  });

  it('requires a valid session on GET /api/auth/me', async () => {
    const anon = await request(app).get('/api/auth/me');
    expect(anon.status).toBe(401);

    db.query
      .mockResolvedValueOnce({
        rows: [
          {
            session_id: 's-1',
            csrf_token: 'a'.repeat(64),
            id: 'u-1',
            email: 'bebin@example.com',
            display_name: 'Bebin',
            status: 'active',
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [{ role: 'musician', status: 'active' }] });

    const authed = await request(app)
      .get('/api/auth/me')
      .set('Cookie', ['taalmel_sid=some-token']);

    expect(authed.status).toBe(200);
    expect(authed.body.user.id).toBe('u-1');
    expect(authed.body.csrfToken).toBe('a'.repeat(64));
  });

  it('requires CSRF token and invalidates session on POST /api/auth/logout', async () => {
    const csrf = 'b'.repeat(64);
    db.query
      .mockResolvedValueOnce({
        rows: [{ session_id: 's-1', csrf_token: csrf, id: 'u-1', status: 'active' }],
      })
      .mockResolvedValueOnce({ rows: [] });

    const noCsrf = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', ['taalmel_sid=some-token']);
    expect(noCsrf.status).toBe(403);

    db.query
      .mockResolvedValueOnce({
        rows: [{ session_id: 's-1', csrf_token: csrf, id: 'u-1', status: 'active' }],
      })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({}); // DELETE FROM sessions

    const ok = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', ['taalmel_sid=some-token'])
      .set('X-CSRF-Token', csrf);

    expect(ok.status).toBe(200);
    expect(ok.body.message).toBe('Logged out');
  });
});
