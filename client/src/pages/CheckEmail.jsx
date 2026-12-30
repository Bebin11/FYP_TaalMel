import { Link } from 'react-router-dom';

export default function CheckEmail() {
  return (
    <section className="card">
      <h1>Check Your Email</h1>
      <p>One more step before soundcheck. Open your verification link to activate your account.</p>
      <p className="muted">
        In this local prototype, the link appears in the Terminal running TaalMel.
      </p>
      <Link to="/login" className="btn">
        Back to log in
      </Link>
    </section>
  );
}
