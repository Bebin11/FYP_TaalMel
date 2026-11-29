const request = require('supertest');
const db = require('../src/db');

jest.mock('../src/db', () => ({
  query: jest.fn(),
  getPool: () => ({ connect: jest.fn(), end: jest.fn() }),
}));

const app = require('../src/app');

describe('Rate limiting & hardening', () => {
  beforeEach(() => jest.clearAllMocks());

  it('includes Helmet security headers and hides X-Powered-By', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('throttles repeated failed logins with 429', async () => {
    db.query.mockResolvedValue({ rows: [] });

    for (let i = 0; i < 5; i += 1) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'WrongPassword1' });
      expect(res.status).toBe(401);
    }

    const throttled = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'WrongPassword1' });

    expect(throttled.status).toBe(429);
    expect(throttled.headers['retry-after']).toBeDefined();
    expect(throttled.body.error).toMatch(/too many requests/i);
  });
});
