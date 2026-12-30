import { env } from 'node:process';
import { URL } from 'node:url';

// API_ORIGIN belongs only to the Vercel development site's production environment.
// Branch previews never forward cookies or form submissions to the shared database.
export default async function gateway(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (
    env.VERCEL_ENV !== 'production' ||
    !/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(env.API_ORIGIN || '')
  ) {
    return res
      .status(503)
      .json({ error: 'Account services are unavailable in this preview.', preview: true });
  }
  const { endpoint, ...query } = req.query;
  if (typeof endpoint !== 'string' || !/^[a-zA-Z0-9_-]+(\/[a-zA-Z0-9_-]+)*$/.test(endpoint)) {
    return res.status(400).json({ error: 'Invalid endpoint' });
  }
  const url = new URL('/api/' + endpoint, env.API_ORIGIN);
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === 'string') url.searchParams.set(key, value);
  }
  const headers = { 'content-type': 'application/json' };
  if (req.headers['x-csrf-token']) headers['x-csrf-token'] = req.headers['x-csrf-token'];
  const cookie = req.headers.cookie?.split(/;\s*/).find((s) => s.startsWith('taalmel_sid='));
  if (cookie) headers.cookie = cookie;
  try {
    const upstream = await fetch(url, {
      method: req.method,
      headers,
      redirect: 'error',
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : JSON.stringify(req.body),
    });
    const data = await upstream.json();
    const cookies = upstream.headers
      .getSetCookie()
      .filter((value) => value.startsWith('taalmel_sid='));
    if (cookies.length) res.setHeader('Set-Cookie', cookies);
    return res.status(upstream.status).json(data);
  } catch {
    return res
      .status(502)
      .json({ error: 'The development API is unavailable. Try again shortly.' });
  }
}
