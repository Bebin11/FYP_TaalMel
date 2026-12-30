const { gmail } = require('../src/services/email');
it('exchanges OAuth credentials and sends a single plain text message to Gmail', async () => {
  const old = process.env.GMAIL_SENDER;
  process.env.GMAIL_SENDER = 'sender@example.com';
  try {
    const send = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'test' }) })
      .mockResolvedValueOnce({ ok: true });
    await gmail('person@example.com', 'Verify', 'test body', send);
    const [url, options] = send.mock.calls[1];
    expect(url).toBe('https://gmail.googleapis.com/gmail/v1/users/me/messages/send');
    expect(options.headers.Authorization).toBe('Bearer test');
    expect(Buffer.from(JSON.parse(options.body).raw, 'base64url').toString()).toContain(
      'To: person@example.com',
    );
    await expect(
      gmail('x@example.com\r\nBcc: another@example.com', 'Verify', 'body', send),
    ).rejects.toThrow();
    expect(send).toHaveBeenCalledTimes(2);
  } finally {
    if (old === undefined) delete process.env.GMAIL_SENDER;
    else process.env.GMAIL_SENDER = old;
  }
});
