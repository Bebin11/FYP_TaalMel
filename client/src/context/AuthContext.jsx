import { createContext, useContext, useEffect, useState } from 'react';
import { api, setCsrfToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children, initialUser = undefined }) {
  const [user, setUser] = useState(initialUser === undefined ? null : initialUser);
  const [loading, setLoading] = useState(initialUser === undefined);

  useEffect(() => {
    if (initialUser !== undefined) return;
    let active = true;

    api
      .get('/auth/me')
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        setCsrfToken(data.csrfToken);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setCsrfToken('');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialUser]);

  async function login(email, password) {
    const data = await api.post('/auth/login', { email, password });
    setCsrfToken(data.csrfToken);
    setUser(data.user);
    return data.user;
  }

  async function register(payload) {
    return api.post('/auth/register', payload);
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      setCsrfToken('');
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
