import { Link, Outlet } from 'react-router-dom';

export default function Layout() {
  return (
    <div>
      <header className="site-header">
        <div className="container nav-bar">
          <Link to="/" className="brand">TaalMel</Link>
          <nav className="nav-links" aria-label="Main navigation">
            <Link to="/">Home</Link>
            <Link to="/register">Register</Link>
            <Link to="/login">Login</Link>
            <Link to="/dashboard">Dashboard</Link>
          </nav>
        </div>
      </header>
      <main className="container main-content">
        <Outlet />
      </main>
    </div>
  );
}
