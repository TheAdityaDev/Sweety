import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api.js';
import Auth, { Brand } from './Auth.jsx';
import Dashboard from './Dashboard.jsx';
import './styles.css';
function App() {
  const [session, setSession] = useState(undefined);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    api('/auth/me', { signal: controller.signal })
      .then(setSession)
      .catch((err) => {
        if (err.name === 'AbortError') return;
        if (err.status === 401) setSession(null);
        else setError(err.message);
      });
    return () => controller.abort();
  }, [retry]);
  if (error)
    return (
      <div className="boot-screen">
        <Brand />
        <p role="alert">{error}</p>
        <button className="button primary" onClick={() => setRetry((r) => r + 1)}>
          Try again
        </button>
      </div>
    );
  if (session === undefined)
    return (
      <div className="boot-screen">
        <Brand />
        <p role="status">Loading your journal…</p>
      </div>
    );
  return session ? (
    <Dashboard session={session} onLogout={() => setSession(null)} />
  ) : (
    <Auth onLogin={setSession} />
  );
}
createRoot(document.getElementById('root')).render(<App />);
