import { Link } from 'react-router-dom';

export default function CheckEmail() {
  return (
    <section className="card">
      <h1>Check Your Email</h1>
      <p>
        If your email address is valid, we have sent a verification link. Click the link to
        activate your account before logging in.
      </p>
      <p className="muted">
        In development, check the backend server console for the verification link.
      </p>
      <Link to="/login" className="btn">
        Go to Login
      </Link>
    </section>
  );
}
