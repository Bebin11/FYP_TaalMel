import { vi } from 'vitest';
import gateway from '../api/gateway';

function response() {
  return { setHeader: vi.fn(), status: vi.fn().mockReturnThis(), json: vi.fn() };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
it('keeps branch previews disconnected even with a configured backend', async () => {
  vi.stubEnv('VERCEL_ENV', 'preview');
  vi.stubEnv('API_ORIGIN', 'https://sample.onrender.com');
  const send = vi.spyOn(globalThis, 'fetch');
  const res = response();
  await gateway({}, res);
  expect(send).not.toHaveBeenCalled();
  expect(res.status).toHaveBeenCalledWith(503);
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ preview: true }));
});
it('proxies only the application cookie and forwards the CSRF token', async () => {
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('API_ORIGIN', 'https://sample.onrender.com');
  const send = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue({
      status: 200,
      json: async () => ({ ok: true }),
      headers: { getSetCookie: () => ['taalmel_sid=; HttpOnly; Secure', 'other=c'] },
    });
  const res = response();
  await gateway(
    {
      method: 'POST',
      headers: { cookie: 'other=b; taalmel_sid=abc', 'x-csrf-token': 'csrf' },
      query: { endpoint: 'auth/logout' },
      body: {},
    },
    res,
  );
  expect(send.mock.calls[0][0].href).toBe('https://sample.onrender.com/api/auth/logout');
  expect(send.mock.calls[0][1].headers).toEqual({
    'content-type': 'application/json',
    cookie: 'taalmel_sid=abc',
    'x-csrf-token': 'csrf',
  });
  expect(res.setHeader).toHaveBeenCalledWith('Set-Cookie', ['taalmel_sid=; HttpOnly; Secure']);
});
