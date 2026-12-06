import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLE_OPTIONS = [
  { id: 'musician', label: 'Musician' },
  { id: 'venue_owner', label: 'Venue Owner (requires verification)' },
  { id: 'organiser', label: 'Event Organiser (requires approval)' },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roles, setRoles] = useState(['musician']);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function toggleRole(roleId) {
    setRoles((prev) =>
      prev.includes(roleId) ? prev.filter((r) => r !== roleId) : [...prev, roleId]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (roles.length === 0) {
      setError('Select at least one role');
      return;
    }

    setSubmitting(true);
    try {
      await register({ displayName, email, password, roles });
      navigate('/check-email');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card">
      <h1>Create an Account</h1>
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="displayName">Display Name</label>
          <input
            id="displayName"
            className="form-input"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            autoComplete="name"
          />
        </div>

        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            className="form-input"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            className="form-input"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
          <p className="muted">At least 8 characters with uppercase, lowercase, and a number.</p>
        </div>

        <fieldset className="form-group checkbox-list">
          <legend>Roles</legend>
          {ROLE_OPTIONS.map((opt) => (
            <label key={opt.id} className="checkbox-item">
              <input
                type="checkbox"
                checked={roles.includes(opt.id)}
                onChange={() => toggleRole(opt.id)}
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </fieldset>

        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Register'}
        </button>
      </form>
      <p className="muted">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </section>
  );
}
