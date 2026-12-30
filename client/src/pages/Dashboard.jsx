import OwnerVerification from '../components/OwnerVerification';
import Curtain from '../components/Curtain';
import PasswordSettings from '../components/PasswordSettings';
import { Brand } from '../components/Record';
import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

function ProfileSettings() {
  const { user, updateProfile } = useAuth();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  async function save(event) {
    event.preventDefault();
    const name = event.currentTarget.elements.displayName.value.trim();
    setError('');
    setSaving(true);
    try {
      await updateProfile(name);
      setSaved(true);
      setOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <button
        className="btn btn-g"
        aria-expanded={open}
        disabled={saving}
        onClick={() => {
          setOpen(!open);
          setSaved(false);
          setError('');
        }}
      >
        Profile settings
      </button>
      {open && (
        <div className="profileSettings stack">
          <form className="stack" onSubmit={save}>
            <label className="form-group">
              Display name
              <input
                className="form-input"
                name="displayName"
                defaultValue={user.displayName}
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
                disabled={saving}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <div className="row">
              <button className="btn btn-p" disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={saving}
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
            </div>
          </form>
          <PasswordSettings />
        </div>
      )}
      {saved && <p role="status">Profile updated.</p>}
    </>
  );
}

export default function Dashboard() {
  const { state } = useLocation();
  const [welcome] = useState(() => state?.welcome === true);
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <main className="accountStage">
      {welcome && <Curtain welcome />}
      <section className="card card-wide pn">
        <div className="passHeader">
          <Brand />
          <span className="imprint">Backstage pass</span>
        </div>
        <h1>Dashboard</h1>
        <p>
          Signed in as <strong>{user.displayName}</strong> ({user.email})
        </p>

        <Link className="btn btn-p" to="/">
          Home →
        </Link>
        <ProfileSettings />
        {user.roles?.some((r) => r.role === 'venue_owner' && r.status === 'pending') && (
          <OwnerVerification />
        )}
        <h2>Your Roles</h2>
        <ul className="role-list">
          {user.roles?.map((r) => (
            <li key={r.role} className="role-item">
              <span>{r.role.replace('_', ' ')}</span>
              <span className={`badge badge-${r.status}`}>{r.status}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? 'Logging out…' : 'Log out'}
        </button>
      </section>
    </main>
  );
}
