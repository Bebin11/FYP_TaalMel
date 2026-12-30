import { createContext, useContext, useEffect, useState } from 'react';
import { api, setCsrfToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children, initialUser = undefined }) {
  const [user, setUser] = useState(initialUser === undefined ? null : initialUser);
  const [loading, setLoading] = useState(initialUser === undefined);

  const [preview, setPreview] = useState(false);
  const [sessionError, fail] = useState('');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!sessionError) return;
    const reconnect = () => retry((n) => n + 1);
    window.addEventListener('online', reconnect);
    return () => window.removeEventListener('online', reconnect);
  }, [sessionError]);
  useEffect(() => {
    if (initialUser !== undefined) return;
    let active = true;
    fail('');
    setLoading(true);

    api
      .get('/auth/me')
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        setCsrfToken(data.csrfToken);
      })
      .catch((e) => {
        if (!active) return;
        if (e.preview) setPreview(true);
        else if (e.status !== 401) fail(e.message);
        setUser(null);
        setCsrfToken('');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialUser, attempt]);

  async function login(email, password) {
    const data = await api.post('/auth/login', { email, password });
    setCsrfToken(data.csrfToken);
    setUser(data.user);
    return data.user;
  }

  async function register(payload) {
    return api.post('/auth/register', payload);
  }

  async function updateProfile(displayName) {
    const { user: updated } = await api.put('/auth/me', { displayName });
    setUser(updated);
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
    <AuthContext.Provider
      value={{ user, loading, preview, login, register, updateProfile, logout }}
    >
      {sessionError ? (
        <main className="stageStatus" role="alert">
          {sessionError}
          <button className="btn btn-p" onClick={() => retry((n) => n + 1)}>
            Retry
          </button>
        </main>
      ) : (
        <>
          {preview && (
            <div className="preview-note" role="status">
              Development preview · Account services are offline. Please use fictional details only.
            </div>
          )}
          {children}
        </>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
