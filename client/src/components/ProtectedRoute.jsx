import { useEffect, useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute() {
  const { pathname, search, hash } = useLocation();
  const { user, loading } = useAuth();

  // A deliberate logout must not become the next member's return destination.
  const entered = useRef(false);
  useEffect(() => {
    if (user) entered.current = true;
  }, [user]);

  if (loading) {
    return (
      <div className="stageStatus" role="status">
        <p>Checking session…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={entered.current ? null : { from: pathname + search + hash }} replace />;
  }

  return <Outlet />;
}
