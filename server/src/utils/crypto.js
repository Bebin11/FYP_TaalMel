const crypto = require('crypto');
const argon2 = require('argon2');

const generateToken = () => crypto.randomBytes(32).toString('hex');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const hashPassword = (password) => argon2.hash(password, { type: argon2.argon2id });

const verifyPassword = (hash, password) => argon2.verify(hash, password);

module.exports = { generateToken, hashToken, hashPassword, verifyPassword };
