const BASE = import.meta.env.VITE_API_URL || '/api';

let csrfToken = '';

export function setCsrfToken(token) {
  csrfToken = token || '';
}

async function request(path, { body, headers = {}, ...opts } = {}) {
  const method = (opts.method || 'GET').toUpperCase();
  const reqHeaders = { 'Content-Type': 'application/json', ...headers };

  if (csrfToken && !['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    reqHeaders['X-CSRF-Token'] = csrfToken;
  }

  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: reqHeaders,
    body: body ? JSON.stringify(body) : undefined,
    ...opts,
  }).catch(() => {
    throw new Error('Unable to reach TaalMel. Check your connection and try again.');
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = res.status;
    err.preview = data.preview === true;
    throw err;
  }
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
};
