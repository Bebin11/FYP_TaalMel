const request = require('supertest');
const db = require('../src/db');

jest.mock('../src/db', () => ({
  query: jest.fn(),
  getPool: () => ({ connect: jest.fn(), end: jest.fn() }),
}));

const app = require('../src/app');

function mockSessionWithRoles(roles) {
  db.query
    .mockResolvedValueOnce({
      rows: [
        {
          session_id: 's-1',
          csrf_token: 'c'.repeat(64),
          id: 'u-1',
          email: 'user@example.com',
          display_name: 'User',
          status: 'active',
        },
      ],
    })
    .mockResolvedValueOnce({ rows: roles });
}

describe('Role-based access control middleware', () => {
  beforeEach(() => jest.clearAllMocks());

  it('denies anonymous users on all protected routes', async () => {
    const r1 = await request(app).get('/api/test/musician');
    const r2 = await request(app).get('/api/test/venue-owner');
    expect(r1.status).toBe(401);
    expect(r2.status).toBe(401);
  });

  it('allows active musician to access musician route', async () => {
    mockSessionWithRoles([{ role: 'musician', status: 'active' }]);
    const res = await request(app)
      .get('/api/test/musician')
      .set('Cookie', ['taalmel_sid=valid']);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, role: 'musician' });
  });

  it('denies pending venue_owner on owner route while allowing active musician route', async () => {
    const roles = [
      { role: 'musician', status: 'active' },
      { role: 'venue_owner', status: 'pending' },
    ];

    mockSessionWithRoles(roles);
    const ownerRes = await request(app)
      .get('/api/test/venue-owner')
      .set('Cookie', ['taalmel_sid=valid']);
    expect(ownerRes.status).toBe(403);

    mockSessionWithRoles(roles);
    const musicianRes = await request(app)
      .get('/api/test/musician')
      .set('Cookie', ['taalmel_sid=valid']);
    expect(musicianRes.status).toBe(200);
  });
});
