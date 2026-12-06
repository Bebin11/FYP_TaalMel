import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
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
    <section className="card card-wide">
      <h1>Dashboard</h1>
      <p>
        Signed in as <strong>{user.displayName}</strong> ({user.email})
      </p>

      <h2>Your Roles</h2>
      <ul className="role-list">
        {user.roles?.map((r) => (
          <li key={r.role} className="role-item">
            <span>{r.role.replace('_', ' ')}</span>
            <span className={`badge badge-${r.status}`}>{r.status}</span>
          </li>
        ))}
      </ul>

      <button type="button" className="btn btn-secondary" onClick={handleLogout} disabled={loggingOut}>
        {loggingOut ? 'Logging out…' : 'Log out'}
      </button>
    </section>
  );
}
