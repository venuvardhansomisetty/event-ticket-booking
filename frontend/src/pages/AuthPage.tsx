import React, { useState } from 'react';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';

type AuthMode = 'login' | 'register';

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-paper px-4 py-12 flex flex-col justify-center">
      <div className="max-w-md w-full mx-auto bg-card border border-rule p-8">
        <p className="text-xs uppercase tracking-widest text-forest font-semibold">
          BoxOffice
        </p>
        <h1 className="font-serif text-3xl font-medium text-ink mt-2">
          {mode === 'login' ? 'Sign in to book tickets' : 'Create your account'}
        </h1>
        <p className="text-sm text-muted mt-1">
          {mode === 'login'
            ? 'Browse upcoming events and manage your bookings.'
            : 'Register to reserve seats for concerts, conferences, and theatre.'}
        </p>

        <div className="flex border-b border-rule mt-6" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => switchMode('login')}
            className={`pb-2.5 px-4 text-sm font-medium border-b-2 transition-colors ${
              mode === 'login'
                ? 'border-forest text-forest'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => switchMode('register')}
            className={`pb-2.5 px-4 text-sm font-medium border-b-2 transition-colors ${
              mode === 'register'
                ? 'border-forest text-forest'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium text-ink">
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="mt-1.5 w-full px-3 py-2 bg-paper border border-rule text-ink text-sm"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-ink">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@example.com"
              className="mt-1.5 w-full px-3 py-2 bg-paper border border-rule text-ink text-sm"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-medium text-ink">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={mode === 'register' ? 6 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'At least 6 characters' : 'Your password'}
              className="mt-1.5 w-full px-3 py-2 bg-paper border border-rule text-ink text-sm"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-danger bg-danger-soft px-3 py-2 border border-rule">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-medium bg-forest text-white hover:bg-forest-hover transition-colors disabled:opacity-50"
          >
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>
      </div>
    </main>
  );
}
