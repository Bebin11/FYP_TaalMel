import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <section className="card card-wide">
      <h1>Welcome to TaalMel</h1>
      <p>Connecting musicians, rehearsal spaces, and gig organisers across Nepal.</p>
      <p>
        <Link to="/register">Create an account</Link> or <Link to="/login">log in</Link> to get started.
      </p>
    </section>
  );
}
