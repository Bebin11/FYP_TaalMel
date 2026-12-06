import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div>
      <header className="site-header">
        <div className="container nav-bar">
          <Link to="/" className="brand">TaalMel</Link>
          <nav className="nav-links" aria-label="Main navigation">
            <Link to="/">Home</Link>
            {user ? (
              <>
                <Link to="/dashboard">Dashboard</Link>
                <button type="button" className="btn btn-secondary" onClick={logout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/register">Register</Link>
                <Link to="/login">Login</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="container main-content">
        <Outlet />
      </main>
    </div>
  );
}
