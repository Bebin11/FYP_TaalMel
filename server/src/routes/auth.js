const { Router } = require('express');
const db = require('../db');
const { generateToken, hashToken, hashPassword, verifyPassword } = require('../utils/crypto');
const { validatePassword, validateRegisterInput, sanitizeString } = require('../utils/validation');
const { sendVerificationEmail, requireMail, validMailbox, demoEmailMode } = require('../services/email');
const { createRateLimiter } = require('../middleware/rateLimiter');
const {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  cookieOptions,
  requireAuth,
  requireCsrf,
} = require('../middleware/auth');

const router = Router();
const GENERIC_REGISTER_MSG = 'If that email is valid, a verification link has been sent.';
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

const registerLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10 });
const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
});
const verifyLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10 });

router.post('/register', registerLimiter, requireMail, async (req, res, next) => {
  try {
    const { error, data } = validateRegisterInput(req.body || {});
    if (error) return res.status(400).json({ error });

    const { email, displayName, password, roles } = data;
    if (!validMailbox(email)) return res.status(400).json({ error: 'Invalid mailbox' });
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
      const demoVerificationUrl = sendVerificationEmail(email, rawToken);
      return res.status(201).json({
        message: GENERIC_REGISTER_MSG,
        ...(demoEmailMode(email) ? { demoVerificationUrl } : {}),
      });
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

router.post('/resend-verification', registerLimiter, requireMail, async (req, res) => {
  const email = sanitizeString(req.body?.email).toLowerCase();
  const token = generateToken();
  if (validMailbox(email)) {
    const result = await db.query(
      `INSERT INTO email_verification_tokens (token_hash,user_id,expires_at)
       SELECT $1,id,NOW()+INTERVAL '24 hours' FROM users
       WHERE LOWER(email)=$2 AND status='active' AND email_verified_at IS NULL
       AND NOT EXISTS (SELECT 1 FROM email_verification_tokens t WHERE t.user_id=users.id
         AND t.expires_at > NOW()+INTERVAL '23 hours 59 minutes')`,
      [hashToken(token), email],
    );
    if (result.rowCount) {
      const demoVerificationUrl = sendVerificationEmail(email, token);
      return res.status(202).json({
        message: 'If eligible, you will receive a verification email.',
        ...(demoEmailMode(email) ? { demoVerificationUrl } : {}),
      });
    }
  }
  res.status(202).json({ message: 'If eligible, you will receive a verification email.' });
});

router.get('/verify-email', verifyLimiter, async (req, res, next) => {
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

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const email = sanitizeString(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const { rows } = await db.query(
      `SELECT id, email, display_name, password_hash, email_verified_at, status
       FROM users WHERE LOWER(email) = $1`,
      [email],
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = rows[0];
    const validPassword = await verifyPassword(user.password_hash, password);
    if (!validPassword || user.status !== 'active') {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!user.email_verified_at) {
      return res.status(403).json({ error: 'Please verify your email before logging in' });
    }

    const sessionToken = generateToken();
    const csrfToken = generateToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    const inserted = await db.query(
      `INSERT INTO sessions (session_token_hash,user_id,csrf_token,expires_at)
       SELECT $1,id,$3,$4 FROM users WHERE id=$2 AND password_hash=$5 AND status='active' FOR SHARE`,
      [hashToken(sessionToken), user.id, csrfToken, expiresAt, user.password_hash],
    );
    if (inserted.rowCount === 0)
      return res.status(401).json({ error: 'Invalid email or password' });

    const { rows: roles } = await db.query(
      `SELECT role, status FROM user_roles WHERE user_id = $1 ORDER BY role`,
      [user.id],
    );

    res.cookie(SESSION_COOKIE, sessionToken, cookieOptions());
    return res.json({
      user: { id: user.id, email: user.email, displayName: user.display_name, roles },
      csrfToken,
    });
  } catch (err) {
    next(err);
  }
});

const passwordLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10 });

router.put('/password', requireAuth, requireCsrf, passwordLimiter, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const invalid = validatePassword(newPassword);
  if (invalid) return res.status(400).json(invalid);
  const {
    rows: [user],
  } = await db.query('SELECT password_hash FROM users WHERE id=$1', [req.user.id]);
  if (
    !user ||
    typeof currentPassword !== 'string' ||
    !currentPassword ||
    !(await verifyPassword(user.password_hash, currentPassword))
  ) {
    return res.status(403).json({ error: 'Current password is incorrect.' });
  }
  if (currentPassword === newPassword) {
    return res.status(400).json({ error: 'Choose a different password.' });
  }

  // Only revoke other sessions if the verified password is still current.
  const result = await db.query(
    `WITH changed AS (
      UPDATE users SET password_hash=$1, updated_at=NOW()
      WHERE id=$2 AND password_hash=$3 AND status='active' RETURNING id
    ), cleared AS (
      DELETE FROM password_resets WHERE user_id IN (SELECT id FROM changed)
    ), revoked AS (
      DELETE FROM sessions WHERE user_id IN (SELECT id FROM changed) AND id<>$4
    ) SELECT id FROM changed`,
    [await hashPassword(newPassword), req.user.id, user.password_hash, req.session.id],
  );
  if (!result.rowCount)
    return res.status(409).json({ error: 'Account changed. Please sign in again.' });
  res.json({ ok: true });
});

router.put('/me', requireAuth, requireCsrf, async (req, res) => {
  const displayName = sanitizeString(req.body?.displayName);
  if (displayName.length < 2 || displayName.length > 80) {
    return res.status(400).json({ error: 'Display name must be between 2 and 80 characters' });
  }
  await db.query('UPDATE users SET display_name=$1, updated_at=NOW() WHERE id=$2', [
    displayName,
    req.user.id,
  ]);
  res.json({ user: { ...req.user, displayName } });
});

router.post('/logout', requireAuth, requireCsrf, async (req, res, next) => {
  try {
    await db.query('DELETE FROM sessions WHERE id = $1', [req.session.id]);
    res.clearCookie(SESSION_COOKIE, cookieOptions(0));
    return res.json({ message: 'Logged out' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user, csrfToken: req.session.csrfToken });
});

module.exports = router;
