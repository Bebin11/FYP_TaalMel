const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db');
const { generateToken, hashToken } = require('../src/utils/crypto');
const sid = generateToken(),
  csrf = generateToken();
let owner;
beforeAll(async () => {
  owner = (
    await db.query(
      "INSERT INTO users(email,display_name,password_hash) VALUES($1,'Owner','unused') RETURNING id",
      [sid + '@example.test'],
    )
  ).rows[0].id;
  await db.query("INSERT INTO user_roles(user_id,role,status) VALUES($1,'venue_owner','active')", [
    owner,
  ]);
  await db.query(
    "INSERT INTO sessions(user_id,session_token_hash,csrf_token,expires_at) VALUES($1,$2,$3,now()+interval '1 hour')",
    [owner, hashToken(sid), csrf],
  );
});
afterAll(async () => {
  await db.query('DELETE FROM rooms WHERE venue_id IN (SELECT id FROM venues WHERE owner_id=$1)', [
    owner,
  ]);
  await db.query('DELETE FROM venues WHERE owner_id=$1', [owner]);
  await db.query('DELETE FROM users WHERE id=$1', [owner]);
  await db.getPool().end();
});
const base = '/api/owner/venues';
const call = (method, path = '') =>
  request(app)
    [method](base + path)
    .set('Cookie', 'taalmel_sid=' + sid)
    .set('X-CSRF-Token', csrf);
it('persists venue and room replacements and serializes duplicate room names', async () => {
  const venue = { name: 'Studio', address: 'Kathmandu' };
  await request(app).get(base).expect(401);
  await request(app)
    .post(base)
    .set('Cookie', 'taalmel_sid=' + sid)
    .send(venue)
    .expect(403);
  await call('post')
    .send({ ...venue, address: ' ' })
    .expect(400);
  const {
    body: { id },
  } = await call('post').send(venue).expect(201);
  const path = '/' + id + '/rooms';
  const room = { name: 'A', capacity: 5, hourly_rate_npr: 500, equipment: ['Drums'] };
  await call('post', path)
    .send({ ...room, capacity: 0 })
    .expect(400);
  const results = await Promise.all(
    ['A', ' a '].map((name) => call('post', path).send({ ...room, name })),
  );
  expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  const saved = results.find((r) => r.status === 201).body;
  expect(saved).toMatchObject({ venue_id: id, capacity: 5, paused: false, equipment: ['Drums'] });
  await expect(
    db.query('UPDATE rooms SET hourly_rate_npr=0 WHERE id=$1', [saved.id]),
  ).rejects.toMatchObject({ code: '23514' });
  await expect(db.query('DELETE FROM venues WHERE id=$1', [id])).rejects.toMatchObject({
    code: '23503',
  });
  const updated = { ...room, paused: true, capacity: 8 };
  await call('put', path + '/' + saved.id)
    .send(updated)
    .expect(200);
  venue.address = 'Lalitpur';
  await call('put', '/' + id)
    .send(venue)
    .expect(200);
  const { body } = await call('get').expect(200);
  expect(body.venues).toEqual([
    { ...venue, id, rooms: [{ ...updated, id: saved.id, venue_id: id }] },
  ]);
});
