const request = require('supertest');
const db = require('../src/db');
const app = require('../src/app');
const mail = require('../src/services/email');
const { hashToken, hashPassword } = require('../src/utils/crypto');
afterAll(async () => db.getPool().end());
it('rejects expiry, consumes a reset once under concurrency and revokes sessions', async () => {
  const email = 'reset-test@example.com';
  const spy = jest.spyOn(mail, 'deliver').mockImplementation(() => {});
  const {
    rows: [{ id }],
  } = await db.query(
    "INSERT INTO users(email,password_hash,display_name,email_verified_at) VALUES($1,$2,'Test',NOW()) RETURNING id",
    [email, await hashPassword('FirstPass1')],
  );
  try {
    const login = (password) => request(app).post('/api/auth/login').send({ email, password });
    const first = await login('FirstPass1').expect(200);
    const forgot = (email) =>
      request(app).post('/api/auth/forgot-password').send({ email }).expect(202);
    expect((await forgot('missing@example.com')).body).toEqual((await forgot(email)).body);
    await forgot(email);
    expect(spy).toHaveBeenCalledTimes(1);
    const code = () => spy.mock.calls.at(-1)[2].split('\n').pop();
    const reset = (token) =>
      request(app).post('/api/auth/reset-password').send({ token, newPassword: 'NextPass2' });
    const expired = code();
    expect(
      (
        await db.query(
          'UPDATE password_resets SET expires_at=NOW() WHERE user_id=$1 RETURNING token_hash',
          [id],
        )
      ).rows[0].token_hash,
    ).toBe(hashToken(expired));
    await reset(expired).expect(400);
    await forgot(email);
    const token = code();
    const replies = await Promise.all([reset(token), reset(token)]);
    expect(replies.map((r) => r.status).sort()).toEqual([200, 400]);
    await reset(token).expect(400);
    await request(app).get('/api/auth/me').set('Cookie', first.headers['set-cookie']).expect(401);
    await login('FirstPass1').expect(401);
    await login('NextPass2').expect(200);
  } finally {
    spy.mockRestore();
    await db.query('DELETE FROM users WHERE id=$1', [id]);
  }
});
