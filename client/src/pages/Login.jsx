import Auth from "../components/Gate";
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login, preview } = useAuth();
  const from = useLocation().state?.from;
  const navigate = useNavigate();

  const [visible, reveal] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login(email, password);
      const destination = typeof from === 'string' && /^\/dashboard([/?#]|$)/.test(from)
        ? from : '/dashboard';
      navigate(destination, { replace: true, state: { welcome: true } });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Auth submit={handleSubmit}>
      <section className="card">
        <h1>Log In</h1>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        
        <div>
          <div className="form-group">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              className="form-input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              className="form-input"
              type={visible ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          <button type="button" className="reveal-password" onClick={() => reveal(!visible)}>
              {visible ? 'Hide password' : 'Show password'}
            </button>
            <button
            type="submit"
            className="btn btn-p btn-lg"
            disabled={preview || submitting}
          >
            {submitting ? "Logging in…" : "Log In"}
          </button>
        </div>
        <p className="muted">
          Need an account? <Link to="/register">Register</Link>
        </p>
      </section>
    </Auth>
  );
}
