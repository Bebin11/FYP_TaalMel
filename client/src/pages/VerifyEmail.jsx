import { useEffect, useState, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState(token ? 'loading' : 'error');
  const [message, setMessage] = useState(token ? '' : 'Missing verification token.');

  const verification = useRef(null);
  useEffect(() => {
    if (!token) return;
    let active = true;

    if (verification.current?.token !== token)
      verification.current = {
        token,
        request: api.get(`/auth/verify-email?token=${encodeURIComponent(token)}`),
      };
    verification.current.request
      .then((data) => {
        if (!active) return;
        setStatus('success');
        setMessage(data.message || 'Email verified successfully.');
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(err.message || 'Invalid or expired verification token.');
      });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <section className="card">
      <h1>Email Verification</h1>
      {status === 'loading' && <p role="status">Verifying your email…</p>}
      {status === 'success' && (
        <>
          <div className="alert alert-success" role="status">
            {message}
          </div>
          <Link to="/login" className="btn">
            Log in now
          </Link>
        </>
      )}
      {status === 'error' && (
        <>
          <div className="alert alert-error" role="alert">
            {message}
          </div>
          <p>Already verified? Try signing in first.</p>
          <Link to="/login" className="btn">Log in</Link>
          <Link to="/register">Register again</Link>
        </>
      )}
    </section>
  );
}
