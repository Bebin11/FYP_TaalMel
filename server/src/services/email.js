const { URLSearchParams } = require('node:url');
const config = require('../config');

function configured() {
  const e = process.env;
  return Boolean(
    e.GMAIL_CLIENT_ID &&
    e.GMAIL_CLIENT_SECRET &&
    e.GMAIL_REFRESH_TOKEN &&
    e.GMAIL_SENDER &&
    /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(e.PUBLIC_API_ORIGIN || ''),
  );
}
function demoEmailMode(to) {
  return process.env.DEMO_EMAIL_MODE === 'true' &&
    typeof to === 'string' &&
    to.trim().toLowerCase().endsWith('@example.test');
}
function requireMail(req, res, next) {
  if (config.nodeEnv !== 'test' && !configured() && !demoEmailMode(req.body?.email)) {
    return res.status(503).json({ error: 'Email delivery is not configured' });
  }
  next();
}
const validMailbox = (value) =>
  typeof value === 'string' && /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value);

async function gmail(to, subject, text, send = globalThis.fetch) {
  const e = process.env;
  if (!validMailbox(to) || !validMailbox(e.GMAIL_SENDER)) throw new Error('Invalid mailbox');
  const auth = await send('https://oauth2.googleapis.com/token', {
    method: 'POST',
    signal: globalThis.AbortSignal.timeout(10000),
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: e.GMAIL_CLIENT_ID,
      client_secret: e.GMAIL_CLIENT_SECRET,
      refresh_token: e.GMAIL_REFRESH_TOKEN,
    }),
  });
  if (!auth.ok) throw new Error('Gmail authorization failed');
  const token = (await auth.json()).access_token;
  if (!token) throw new Error('Missing Gmail access token');
  const raw = Buffer.from(
    [
      'From: ' + e.GMAIL_SENDER,
      'To: ' + to,
      'Subject: ' + subject,
      'Content-Type: text/plain; charset=UTF-8',
      '',
      text,
    ].join('\r\n'),
  ).toString('base64url');
  const result = await send('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    signal: globalThis.AbortSignal.timeout(10000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw }),
  });
  if (!result.ok) throw new Error('Gmail delivery failed');
}
function deliver(to, subject, text) {
  if (config.nodeEnv === 'test') return;
  gmail(to, subject, text).catch(() =>
    console.error('[mail] Delivery failed. Check Gmail configuration.'),
  );
}
function sendVerificationEmail(to, token) {
  const link = `${process.env.PUBLIC_API_ORIGIN}/api/auth/verify-email?token=${token}`;
  if (!demoEmailMode(to)) deliver(to, 'Verify your TaalMel email', 'Verify within 24 hours: ' + link);
  return link;
}
module.exports = { requireMail, validMailbox, demoEmailMode, gmail, sendVerificationEmail, deliver };
