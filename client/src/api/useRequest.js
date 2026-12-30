import { useCallback, useEffect, useRef, useState } from 'react';

// Refresh reads on reconnect. Never replay a mutation whose outcome is uncertain.
export function useRequest() {
  const [error, setError] = useState('');
  const latest = useRef(0);
  const run = useCallback(async (request) => {
    const id = ++latest.current;
    setError('');
    try {
      const result = await request();
      if (id !== latest.current) return;
      setError('');
      return result;
    } catch (e) {
      if (id === latest.current) setError(e.message);
    }
  }, []);
  return { run, error, clear: () => setError('') };
}

export function useReconnect(refresh) {
  useEffect(() => {
    if (!refresh) return;
    const online = () => refresh();
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
  }, [refresh]);
}
