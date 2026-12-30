import { useState } from 'react';
import { Brand, Disc } from './Record';
const rolesList = [
  ['musician', 'Musician', 'Play solo or with a band'],
  ['venue_owner', 'Venue owner', 'Manage rooms and bookings'],
  ['organiser', 'Organiser', 'Post gigs and review pitches'],
];
export default function Gate({ children, submit, roles, toggle, busy, error, preview }) {
  const [visible, reveal] = useState(false);
  return (
    <main className="gate">
      <aside>
        <Brand />
        <div className="sleeveArt">
          <Disc />
        </div>
        <div className="edition">TaalMel Records · Kathmandu</div>
      </aside>
      <form onSubmit={submit}>
        <div className="imprint">Backstage / {children ? 'Member access' : 'New member'}</div>
        {children || (
          <section className="card">
            <h1>Join TaalMel.</h1>
            <p>
              Already a member? <a href="/login">Log in</a>
            </p>
            <fieldset>
              <legend>Choose one or more roles</legend>
              <p>
                Choose your roles now. Venue owners and organisers need approval before they can
                list rooms or post gigs.
              </p>
              {rolesList.map(([role, title, copy]) => (
                <button
                  type="button"
                  key={role}
                  aria-pressed={roles.includes(role)}
                  onClick={() => toggle(role)}
                >
                  <strong>{title}</strong> {copy}
                </button>
              ))}
            </fieldset>
            {[
              ['displayName', 'Full name', 'text', 'name'],
              ['email', 'Email', 'email', 'email'],
              ['password', 'Password', 'password', 'new-password'],
            ].map(([name, label, type, auto]) => (
              <label className="form-group" key={name}>
                {label}
                <input
                  className="form-input"
                  name={name}
                  type={type === 'password' && visible ? 'text' : type}
                  autoComplete={auto}
                  minLength={type === 'password' ? 8 : name === 'displayName' ? 2 : undefined}
                  maxLength={name === 'displayName' ? 80 : undefined}
                  required
                  placeholder={type === 'password' ? 'At least 8 characters' : ''}
                />
                {type === 'password' && (
                  <span className="passwordHelp">
                    Use at least 8 characters with uppercase, lowercase and a number.
                  </span>
                )}
              </label>
            ))}
            <button type="button" className="reveal-password" onClick={() => reveal(!visible)}>
              {visible ? 'Hide password' : 'Show password'}
            </button>
            {error && <p role="alert">{error}</p>}
            <button className="btn btn-p" disabled={busy || preview}>
              {busy ? 'Creating account…' : 'Create account'}
            </button>
            <p>The local launcher prints your verification link in Terminal.</p>
          </section>
        )}
      </form>
    </main>
  );
}
