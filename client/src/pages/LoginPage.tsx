import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { loginAccount, setStoredToken } from '../api/auth-api';
import { AuthLayout } from '../components/AuthLayout';

interface LoginLocationState {
  from?: string;
}

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LoginLocationState | null;
  const destination =
    state?.from?.startsWith('/') && !state.from.startsWith('//')
      ? state.from
      : '/';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const result = await loginAccount({
        email: email.trim(),
        password,
      });
      setStoredToken(result.token);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout mode="login">
      <section className="auth-form-card" aria-labelledby="login-title">
        <span className="auth-form-kicker">YOUR DORMFIX ACCOUNT</span>
        <h2 id="login-title">Welcome back</h2>
        <p className="auth-form-intro">
          Sign in to submit a repair request and follow its progress.
        </p>

        <form className="auth-form-stack" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              className="auth-input"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@fpt.edu.vn"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <div className="auth-label-row">
              <label htmlFor="login-password">Password</label>
              <span>Use your DormFix password</span>
            </div>
            <input
              id="login-password"
              className="auth-input"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          {error && (
            <p className="error-banner auth-error" role="alert">
              {error}
            </p>
          )}

          <button className="btn btn-primary auth-submit-button" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
            <span aria-hidden="true">→</span>
          </button>
        </form>

        <p className="auth-form-switch">
          Don’t have an account? <Link to="/register">Register as a student</Link>
        </p>
      </section>
    </AuthLayout>
  );
}
