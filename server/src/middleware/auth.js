const crypto = require('crypto');
const db = require('../db');
const config = require('../config');
const { hashToken } = require('../utils/crypto');

const SESSION_COOKIE = 'taalmel_sid';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function cookieOptions(maxAge = SESSION_TTL_MS) {
  return {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  };
}

async function requireAuth(req, res, next) {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE];
    if (!rawToken) return res.status(401).json({ error: 'Authentication required' });

    const tokenHash = hashToken(rawToken);
    const { rows } = await db.query(
      `SELECT s.id AS session_id, s.csrf_token, u.id, u.email, u.display_name, u.status
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.session_token_hash = $1 AND s.expires_at > NOW() AND u.status = 'active'`,
      [tokenHash]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const row = rows[0];
    const { rows: roleRows } = await db.query(
      `SELECT role, status FROM user_roles WHERE user_id = $1 ORDER BY role`,
      [row.id]
    );

    req.user = {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      roles: roleRows,
    };
    req.session = { id: row.session_id, csrfToken: row.csrf_token };
    next();
  } catch (err) {
    next(err);
  }
}

function requireCsrf(req, res, next) {
  const sent = req.get('x-csrf-token') || '';
  const expected = req.session?.csrfToken || '';

  if (!sent || !expected || sent.length !== expected.length) {
    return res.status(403).json({ error: 'Invalid CSRF token' });
  }

  const valid = crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(expected));
  if (!valid) {
    return res.status(403).json({ error: 'Invalid CSRF token' });
  }
  next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const hasActiveRole = req.user.roles?.some((r) => r.role === role && r.status === 'active');
    if (!hasActiveRole) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

module.exports = {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  cookieOptions,
  requireAuth,
  requireCsrf,
  requireRole,
};
