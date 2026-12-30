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

module.exports = {SESSION_COOKIE,SESSION_TTL_MS,cookieOptions};
