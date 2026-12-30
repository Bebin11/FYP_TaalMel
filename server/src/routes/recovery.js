const { Router } = require('express');
const db = require('../db');
const { generateToken, hashToken, hashPassword } = require('../utils/crypto');
const { sanitizeString, validatePassword } = require('../utils/validation');
const mail = require('../services/email');
const { createRateLimiter } = require('../middleware/rateLimiter');
const router = Router();
const limit = () => createRateLimiter({ windowMs: 900000, max: 10 });

router.post('/forgot-password', limit(), mail.requireMail, async (req, res) => {
  const email = sanitizeString(req.body?.email).toLowerCase();
  const token = generateToken();
  if (mail.validMailbox(email)) {
    const issued = await db.query(
      `INSERT INTO password_resets(user_id,token_hash,expires_at)
 SELECT id,$1,NOW()+INTERVAL '15 minutes' FROM users
 WHERE LOWER(email)=$2 AND status='active' AND email_verified_at IS NOT NULL
 ON CONFLICT(user_id) DO UPDATE SET token_hash=EXCLUDED.token_hash,expires_at=EXCLUDED.expires_at
 WHERE password_resets.expires_at <= NOW()+INTERVAL '14 minutes'`,
      [hashToken(token), email],
    );
    if (issued.rowCount)
      mail.deliver(
        email,
        'Reset your TaalMel password',
        'Your single-use password reset code expires in 15 minutes. If you did not request this, ignore this message.\n\n' +
          token,
      );
  }
  res.status(202).json({ message: 'If eligible, you will receive a password reset code.' });
});

router.post('/reset-password', limit(), async (req, res) => {
  const { token, newPassword } = req.body || {};
  const invalid = validatePassword(newPassword);
  if (invalid) return res.status(400).json(invalid);
  const reject = () => res.status(400).json({ error: 'Invalid or expired reset code' });
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return reject();
  const digest = hashToken(token);
  const candidate = await db.query(
    'SELECT user_id FROM password_resets WHERE token_hash=$1 AND expires_at>NOW()',
    [digest],
  );
  if (!candidate.rowCount) return reject();
  const id = candidate.rows[0].user_id;
  const password = await hashPassword(newPassword);
  const client = await db.getPool().connect();
  try {
    await client.query('BEGIN');
    const user = await client.query(
      "SELECT id FROM users WHERE id=$1 AND status='active' AND email_verified_at IS NOT NULL FOR UPDATE",
      [id],
    );
    const consumed = await client.query(
      'DELETE FROM password_resets WHERE user_id=$1 AND token_hash=$2 AND expires_at>clock_timestamp()',
      [id, digest],
    );
    if (!user.rowCount || !consumed.rowCount) {
      await client.query('ROLLBACK');
      return reject();
    }
    await client.query('UPDATE users SET password_hash=$1, updated_at=NOW() WHERE id=$2', [
      password,
      id,
    ]);
    await client.query('DELETE FROM sessions WHERE user_id=$1', [id]);
    await client.query('COMMIT');
    return res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});
module.exports = router;
