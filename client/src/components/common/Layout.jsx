import { useState } from 'react';
import Brand from './Brand.jsx';

export default function Layout({ session, onLogout, children }) {
  const [error, setError] = useState('');
  async function signOut() {
    try {
      await onLogout();
    } catch (error) {
      setError(error.message);
    }
  }
  return (
    <>
      <header className="app-header">
        <div className="container d-flex align-items-center justify-content-between gap-3 py-3">
          <Brand />
          <div className="d-flex align-items-center gap-3">
            <span className="account-name">{session.user.name}</span>
            <button className="btn btn-sm btn-outline-secondary" onClick={signOut}>
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="container py-4">
        {error && (
          <p role="alert" className="alert alert-danger">
            {error}
          </p>
        )}
        {children}
        <footer className="text-secondary small mt-4">Dates: {session.timeZone}</footer>
      </main>
    </>
  );
}
