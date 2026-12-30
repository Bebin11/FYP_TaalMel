import { useState } from 'react';
import { api } from '../api/client';

export default function PasswordSettings() {
  const [visible, reveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { currentPassword, newPassword, confirmPassword } = Object.fromEntries(
      new window.FormData(form),
    );
    setError('');
    setSaved(false);
    if (newPassword !== confirmPassword) return setError('The new passwords do not match.');
    if (newPassword === currentPassword) return setError('Choose a different password.');
    setBusy(true);
    try {
      await api.put('/auth/password', { currentPassword, newPassword });
      form.reset();
      reveal(false);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <details
      className="passwordSettings"
      onToggle={(e) => {
        if (!e.currentTarget.open) reveal(false);
      }}
    >
      <summary>Change password</summary>
      <form
        className="stack"
        onSubmit={submit}
        onInput={() => {
          setError('');
          setSaved(false);
        }}
      >
        <label className="form-group">
          Current password
          <input
            className="form-input"
            name="currentPassword"
            type={visible ? 'text' : 'password'}
            autoComplete="current-password"
            required
            disabled={busy}
          />
        </label>
        <label className="form-group">
          New password
          <input
            className="form-input"
            name="newPassword"
            type={visible ? 'text' : 'password'}
            autoComplete="new-password"
            minLength={8}
            aria-describedby="password-rule"
            required
            disabled={busy}
          />
        </label>
        <small id="password-rule">
          Use at least 8 characters with uppercase, lowercase and a number.
        </small>
        <label className="form-group">
          Confirm new password
          <input
            className="form-input"
            name="confirmPassword"
            type={visible ? 'text' : 'password'}
            autoComplete="new-password"
            minLength={8}
            required
            disabled={busy}
          />
        </label>
        <button type="button" className="reveal-password" onClick={() => reveal(!visible)}>
          {visible ? 'Hide passwords' : 'Show passwords'}
        </button>
        <small>Changing your password signs you out of other sessions.</small>
        {error && <p role="alert">{error}</p>}
        {saved && <p role="status">Password changed. You’re still signed in here.</p>}
        <button className="btn btn-p" disabled={busy}>
          {busy ? 'Updating…' : 'Update password'}
        </button>
      </form>
    </details>
  );
}
