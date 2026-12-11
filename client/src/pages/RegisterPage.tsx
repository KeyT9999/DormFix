import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { registerAccount, setStoredToken } from '../api/auth-api';
import { AuthLayout } from '../components/AuthLayout';

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [staffInviteCode, setStaffInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const result = await registerAccount({
        name: name.trim(),
        email: email.trim(),
        password,
        ...(staffInviteCode.trim()
          ? { staffInviteCode: staffInviteCode.trim() }
          : {}),
      });
      setStoredToken(result.token);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout mode="register">
      <section className="auth-form-card" aria-labelledby="register-title">
        <span className="auth-form-kicker">GET STARTED</span>
        <h2 id="register-title">Create your account</h2>
        <p className="auth-form-intro">
          Join DormFix to report issues and keep track of repairs in your room.
        </p>

        <form className="auth-form-stack" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="register-name">Full name</label>
            <input
              id="register-name"
              className="auth-input"
              type="text"
              autoComplete="name"
              placeholder="e.g. Nguyen Lan"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-email">Email address</label>
            <input
              id="register-email"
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
              <label htmlFor="register-password">Password</label>
              <span>At least 8 characters</span>
            </div>
            <input
              id="register-password"
              className="auth-input"
              type="password"
              autoComplete="new-password"
              placeholder="Create a password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-staff-code">
              Staff invite code <span className="auth-optional">Optional</span>
            </label>
            <input
              id="register-staff-code"
              className="auth-input"
              type="password"
              autoComplete="off"
              placeholder="For dorm staff only"
              value={staffInviteCode}
              onChange={(event) => setStaffInviteCode(event.target.value)}
            />
            <p className="auth-field-hint">
              Leave blank to create a student account.
            </p>
          </div>

          {error && (
            <p className="error-banner auth-error" role="alert">
              {error}
            </p>
          )}

          <button className="btn btn-primary auth-submit-button" type="submit" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
            <span aria-hidden="true">→</span>
          </button>
        </form>

        <p className="auth-form-switch">
          Already registered? <Link to="/login">Sign in instead</Link>
        </p>
      </section>
    </AuthLayout>
  );
}
