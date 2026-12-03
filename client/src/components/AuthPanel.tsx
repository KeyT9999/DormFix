import { useState, type SubmitEvent } from 'react';
import { loginAccount, registerAccount } from '../api/auth-api';
import type { AuthResponse, AuthUser } from '../types/auth';

interface AuthPanelProps {
  currentUser: AuthUser | null;
  onAuthenticated: (result: AuthResponse) => void;
  onSignOut: () => void;
}

type AuthMode = 'login' | 'register';

export function AuthPanel({
  currentUser,
  onAuthenticated,
  onSignOut,
}: AuthPanelProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [staffInviteCode, setStaffInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (currentUser) {
    return (
      <section className="panel auth-bar" aria-label="Account session">
        <div className="auth-user-info">
          <span className={`badge role-badge role-${currentUser.role}`}>
            {currentUser.role === 'staff' ? 'Dorm Staff' : 'Student'}
          </span>
          <strong>{currentUser.name}</strong>
          <span className="auth-email">({currentUser.email})</span>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onSignOut}
        >
          Sign out
        </button>
      </section>
    );
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Email is required');
      return;
    }
    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Name must be at least 2 characters');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters');
        return;
      }
    } else if (!password) {
      setError('Password is required');
      return;
    }

    setBusy(true);
    try {
      const result =
        mode === 'register'
          ? await registerAccount({
              name: name.trim(),
              email: cleanEmail,
              password,
              ...(staffInviteCode.trim()
                ? { staffInviteCode: staffInviteCode.trim() }
                : {}),
            })
          : await loginAccount({ email: cleanEmail, password });

      setName('');
      setEmail('');
      setPassword('');
      setStaffInviteCode('');
      onAuthenticated(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel auth-panel" aria-label="Sign in or register">
      <div className="panel-header auth-header">
        <div>
          <h2>
            {mode === 'login' ? 'Sign In to DormFix' : 'Create Student Account'}
          </h2>
          <p className="auth-hint">
            Sign in to submit requests and manage your own tickets.
          </p>
        </div>
        <div className="filter-tabs" role="tablist" aria-label="Auth mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`filter-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`filter-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError(null);
            }}
          >
            Register
          </button>
        </div>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {mode === 'register' && (
          <div className="field">
            <label htmlFor="auth-name">Full Name *</label>
            <input
              id="auth-name"
              type="text"
              placeholder="e.g. Nguyen Lan"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="auth-email">Email *</label>
          <input
            id="auth-email"
            type="email"
            placeholder="student@fpt.edu.vn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="auth-password">
            Password *{mode === 'register' ? ' (min 8 chars)' : ''}
          </label>
          <input
            id="auth-password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {mode === 'register' && (
          <div className="field">
            <label htmlFor="auth-staff-code">
              Staff Invite Code (optional)
            </label>
            <input
              id="auth-staff-code"
              type="password"
              placeholder="Dorm staff only"
              value={staffInviteCode}
              onChange={(e) => setStaffInviteCode(e.target.value)}
            />
          </div>
        )}

        <div className="auth-submit">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Register'}
          </button>
        </div>
      </form>

      {error && (
        <p className="error-banner auth-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
