const request = require('supertest');
const { hashToken } = require('../src/utils/crypto');

const mockClient = {
  query: jest.fn(),
  release: jest.fn(),
};

jest.mock('../src/db', () => ({
  query: jest.fn(),
  getPool: () => ({
    connect: jest.fn().mockResolvedValue(mockClient),
    end: jest.fn(),
  }),
}));

const app = require('../src/app');

describe('Auth Registration & Verification (unit)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('registers a valid user with musician active and venue_owner pending', async () => {
    mockClient.query
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [] }) // existing user check
      .mockResolvedValueOnce({ rows: [{ id: 'user-123' }] }) // INSERT users
      .mockResolvedValueOnce({}) // INSERT role musician
      .mockResolvedValueOnce({}) // INSERT role venue_owner
      .mockResolvedValueOnce({}) // INSERT email_verification_tokens
      .mockResolvedValueOnce({}); // COMMIT

    const res = await request(app).post('/api/auth/register').send({
      email: 'Bebin@Example.com',
      password: 'Password123',
      displayName: 'Bebin',
      roles: ['musician', 'venue_owner'],
    });

    expect(res.status).toBe(201);
    expect(res.body.message).toMatch(/verification link/i);

    const roleInserts = mockClient.query.mock.calls.filter(([sql]) =>
      sql.includes('INSERT INTO user_roles')
    );
    expect(roleInserts).toHaveLength(2);
    expect(roleInserts[0][1]).toEqual(['user-123', 'musician', 'active']);
    expect(roleInserts[1][1]).toEqual(['user-123', 'venue_owner', 'pending']);

    const tokenInsert = mockClient.query.mock.calls.find(([sql]) =>
      sql.includes('email_verification_tokens')
    );
    expect(tokenInsert[1][0]).toHaveLength(64); // SHA-256 hex
  });

  it('handles duplicate email without revealing registration status', async () => {
    mockClient.query
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 'existing-id' }] }) // existing user
      .mockResolvedValueOnce({}); // ROLLBACK

    const res = await request(app).post('/api/auth/register').send({
      email: 'existing@example.com',
      password: 'Password123',
      displayName: 'Existing',
    });

    expect(res.status).toBe(201);
    expect(res.body.message).toMatch(/verification link/i);
  });

  it('rejects weak passwords', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'user@example.com',
      password: 'weak',
      displayName: 'User',
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/8 characters/i);
  });

  it('rejects admin role self-assignment', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'user@example.com',
      password: 'Password123',
      displayName: 'User',
      roles: ['admin'],
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid role/i);
  });

  it('verifies a valid token once and rejects reuse or expired tokens', async () => {
    const rawToken = 'valid-token-123';
    mockClient.query
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ user_id: 'user-123' }] }) // UPDATE token
      .mockResolvedValueOnce({}) // UPDATE users
      .mockResolvedValueOnce({}); // COMMIT

    const okRes = await request(app).get(`/api/auth/verify-email?token=${rawToken}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.message).toMatch(/verified/i);

    const updateTokenCall = mockClient.query.mock.calls[1];
    expect(updateTokenCall[1]).toEqual([hashToken(rawToken)]);

    // Reuse / expired returns 0 rows
    mockClient.query
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [] }) // UPDATE token returns empty
      .mockResolvedValueOnce({}); // ROLLBACK

    const reuseRes = await request(app).get(`/api/auth/verify-email?token=${rawToken}`);
    expect(reuseRes.status).toBe(400);
    expect(reuseRes.body.error).toMatch(/invalid or expired/i);
  });
});
