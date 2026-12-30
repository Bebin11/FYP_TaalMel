const { Router } = require('express');
const db = require('../db');
const { generateToken, hashToken, hashPassword } = require('../utils/crypto');
const { validateRegisterInput } = require('../utils/validation');
const { sendVerificationEmail } = require('../services/email');
const router = Router();
const GENERIC_REGISTER_MSG = 'If that email is valid, a verification link has been sent.';
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;


router.post('/register', async (req, res, next) => {
  try {
    const { error, data } = validateRegisterInput(req.body || {});
    if (error) return res.status(400).json({ error });

    const { email, displayName, password, roles } = data;
    const passwordHash = await hashPassword(password);
    const client = await db.getPool().connect();

    try {
      await client.query('BEGIN');

      const existing = await client.query('SELECT id FROM users WHERE LOWER(email) = $1', [email]);
      if (existing.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(201).json({ message: GENERIC_REGISTER_MSG });
      }

      const { rows } = await client.query(
        `INSERT INTO users (email, password_hash, display_name)
         VALUES ($1, $2, $3) RETURNING id`,
        [email, passwordHash, displayName],
      );
      const userId = rows[0].id;

      for (const role of roles) {
        const status = role === 'musician' ? 'active' : 'pending';
        await client.query(`INSERT INTO user_roles (user_id, role, status) VALUES ($1, $2, $3)`, [
          userId,
          role,
          status,
        ]);
      }

      const rawToken = generateToken();
      const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);
      await client.query(
        `INSERT INTO email_verification_tokens (token_hash, user_id, expires_at)
         VALUES ($1, $2, $3)`,
        [hashToken(rawToken), userId, expiresAt],
      );

      await client.query('COMMIT');
      sendVerificationEmail(email, rawToken);
      return res.status(201).json({ message: GENERIC_REGISTER_MSG });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    next(err);
  }
});

router.get('/verify-email', async (req, res, next) => {
  try {
    const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    if (!token) {
      return res.status(400).json({ error: 'Verification token is required' });
    }

    const tokenHash = hashToken(token);
    const client = await db.getPool().connect();

    try {
      await client.query('BEGIN');

      const { rows } = await client.query(
        `UPDATE email_verification_tokens
         SET used_at = NOW()
         WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()
         RETURNING user_id`,
        [tokenHash],
      );

      if (rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Invalid or expired verification token' });
      }

      await client.query(
        `UPDATE users
         SET email_verified_at = COALESCE(email_verified_at, NOW()), updated_at = NOW()
         WHERE id = $1`,
        [rows[0].user_id],
      );

      await client.query('COMMIT');
      return res.json({ message: 'Email verified successfully' });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    next(err);
  }
});


module.exports = router;
