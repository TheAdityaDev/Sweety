import { useState } from 'react';
import {
  HeartPulse,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  LockKeyhole,
} from 'lucide-react';
import { api } from './api.js';
export function Brand() {
  return (
    <div className="brand">
      <span className="brand-icon">
        <HeartPulse size={26} strokeWidth={2.3} />
      </span>
      <span>
        sweety<span className="brand-dot">.</span>
      </span>
    </div>
  );
}
export default function Auth({ onLogin }) {
  const [signup, setSignup] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  function update(e) {
    setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
    setError('');
  }
  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      onLogin(
        await api('/auth/' + (signup ? 'register' : 'login'), { method: 'POST', body: form }),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-layout">
      <section className="auth-side">
        <Brand />
        <div className="auth-message">
          <div className="auth-visual">
            <span className="floating-icon">
              <HeartPulse size={42} />
            </span>
            <svg viewBox="0 0 300 150" className="auth-curve" aria-hidden="true">
              <path
                d="M0 93 C42 93 43 110 78 83 S130 24 165 65 S211 108 246 45 S275 15 300 36"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
              {[0, 1, 2, 3, 4].map((n) => (
                <circle
                  key={n}
                  cx={[0, 78, 165, 246, 300][n]}
                  cy={[93, 83, 65, 45, 36][n]}
                  r="4.5"
                  fill="currentColor"
                />
              ))}
            </svg>
          </div>
          <h1>
            Every reading
            <br />
            counts.
          </h1>
          <p>
            A little progress, every day. Your private glucose journal helps you keep your readings
            organized.
          </p>
          <div className="auth-features">
            <span>
              <CalendarDays size={17} /> Daily log
            </span>
            <span>
              <ChartNoAxesCombined size={17} /> Monthly insights
            </span>
            <span>
              <LockKeyhole size={17} /> Private by design
            </span>
          </div>
        </div>
        <div className="auth-foot">
          Your health. Your data. Your pace. <ArrowUpRight size={16} />
        </div>
      </section>
      <section className="auth-form-area">
        <div className="auth-form">
          <Brand />
          <h2>{signup ? 'Create your account' : 'Welcome back'}</h2>
          <p className="muted">
            {signup ? 'Start your personal glucose journal.' : 'Log in to your glucose journal.'}
          </p>
          <form onSubmit={submit}>
            {signup && (
              <>
                <label htmlFor="name">Full name</label>
                <input
                  id="name"
                  name="name"
                  autoComplete="name"
                  value={form.name}
                  onChange={update}
                  required
                  maxLength={100}
                  placeholder="Your name"
                />
              </>
            )}
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={update}
              required
              placeholder="you@example.com"
            />
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={signup ? 'new-password' : 'current-password'}
              value={form.password}
              onChange={update}
              required
              minLength={8}
              placeholder="At least 8 characters"
            />
            {error && (
              <p className="alert" role="alert">
                {error}
              </p>
            )}
            <button className="button primary auth-submit" disabled={busy}>
              {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
              <ArrowRight size={18} />
            </button>
          </form>
          <p className="auth-switch">
            {signup ? 'Already have an account?' : 'New to Sweety?'}{' '}
            <button
              className="text-button"
              disabled={busy}
              onClick={() => {
                setSignup(!signup);
                setError('');
              }}
            >
              {signup ? 'Log in' : 'Sign up'}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
