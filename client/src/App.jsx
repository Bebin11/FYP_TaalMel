import Information from './pages/Information';
import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Main, { Lost } from './pages/Home';
import Auth from './components/Gate';
import Register from './pages/Register';
import CheckEmail from './pages/CheckEmail';
import VerifyEmail from './pages/VerifyEmail';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
function PageTitle() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    const pages = {
      '/': 'Find your band',
      '/login': 'Log in',
      '/register': 'Join',
      '/dashboard': 'Account',
      '/privacy': 'Privacy policy',
      '/contact': 'Contact',
      '/check-email': 'Check your email',
      '/verify-email': 'Verify email',
    };
    const path = pathname.replace(/\/$/, '') || '/';
    const title=pages[path]||'Page not found';
    document.title = title + ' · TaalMel';
  }, [pathname, search]);
  return null;
}

export function AppRoutes({ initialUser = undefined }) {
  return (
    <AuthProvider initialUser={initialUser}>
      <PageTitle />
      <Routes>
        <Route path="*" element={<Lost />} />
        <Route path="/" element={<Main />} />
        <Route path="/privacy" element={<Information privacy />} />
        <Route path="/contact" element={<Information />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/check-email"
          element={
            <Auth>
              <CheckEmail />
            </Auth>
          }
        />
        <Route
          path="/verify-email"
          element={
            <Auth>
              <VerifyEmail />
            </Auth>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
