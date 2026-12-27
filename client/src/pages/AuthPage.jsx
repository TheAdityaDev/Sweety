import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, registerSchema } from '../schemas/auth.schema.js';
import { login, register as createAccount } from '../api/auth.api.js';
import Brand from '../components/common/Brand.jsx';

export default function AuthPage({ onLogin }) {
  const [signup, setSignup] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signup ? registerSchema : loginSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  async function submit(data) {
    try {
      onLogin(await (signup ? createAccount(data) : login(data)));
    } catch (error) {
      setError('root', { message: error.message });
    }
  }

  return (
    <main className="auth-page">
      <section className="card auth-card p-4 p-md-5">
        <Brand />
        <h1 className="h3 mt-4">{signup ? 'Create your account' : 'Welcome back'}</h1>
        <p className="text-secondary">Your personal glucose journal</p>
        <form onSubmit={handleSubmit(submit)} noValidate>
          {signup && (
            <div className="mb-3">
              <label htmlFor="name" className="form-label">
                Full name
              </label>
              <input id="name" className="form-control" autoComplete="name" {...register('name')} />
            </div>
          )}
          <div className="mb-3">
            <label htmlFor="email" className="form-label">
              Email address
            </label>
            <input
              id="email"
              type="email"
              className="form-control"
              autoComplete="email"
              {...register('email')}
            />
          </div>
          <div className="mb-3">
            <label htmlFor="password" className="form-label">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="form-control"
              autoComplete={signup ? 'new-password' : 'current-password'}
              {...register('password')}
            />
          </div>
          {Object.values(errors)[0]?.message && (
            <p role="alert" className="alert alert-danger">
              {Object.values(errors)[0].message}
            </p>
          )}
          <button className="btn btn-success w-100" disabled={isSubmitting}>
            {isSubmitting ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
          </button>
        </form>
        <div className="text-center mt-3">
          <span className="text-secondary">
            {signup ? 'Already registered?' : 'New to Sweety?'}
          </span>
          <button
            className="btn btn-link"
            disabled={isSubmitting}
            onClick={() => {
              reset();
              setSignup(!signup);
            }}
          >
            {signup ? 'Log in' : 'Sign up'}
          </button>
        </div>
      </section>
    </main>
  );
}
