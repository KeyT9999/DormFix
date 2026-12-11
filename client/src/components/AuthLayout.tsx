import type { ReactNode } from 'react';
import { Link } from 'react-router';

interface AuthLayoutProps {
  mode: 'login' | 'register';
  children: ReactNode;
}

export function AuthLayout({ mode, children }: AuthLayoutProps) {
  const isLogin = mode === 'login';

  return (
    <div className="auth-page">
      <aside className="auth-aside" aria-label="About DormFix">
        <Link className="auth-brand" to="/" aria-label="DormFix home">
          <span className="app-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M5 14.2 16 5l11 9.2v12H5v-12Z" />
              <path d="M12 26.2v-8h8v8M11 13h.01M21 13h.01" />
            </svg>
          </span>
          <span>DormFix</span>
        </Link>

        <div className="auth-aside-content">
          <p className="auth-eyebrow">FPT DORMITORY SUPPORT</p>
          <h1>Repairs, with a clear next step.</h1>
          <p className="auth-aside-description">
            Report a room issue, follow its progress, and stay in the loop from
            the first note to the final fix.
          </p>

          <ol className="auth-steps">
            <li>
              <span>01</span>
              <div>
                <strong>Report it once</strong>
                <p>Keep the room and issue details together.</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>See what happens</strong>
                <p>Follow updates without chasing the front desk.</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>Close the loop</strong>
                <p>Staff can leave a note when work is done.</p>
              </div>
            </li>
          </ol>
        </div>

        <section className="auth-ticket" aria-label="Example maintenance request">
          <div className="auth-ticket-topline">
            <span>EXAMPLE REQUEST</span>
            <span className="auth-ticket-status">In progress</span>
          </div>
          <h2>Water dripping from the ceiling</h2>
          <p className="auth-ticket-meta">Room A-304 <span>·</span> Plumbing</p>
          <div className="auth-ticket-progress" aria-hidden="true">
            <span />
          </div>
          <p className="auth-ticket-note">Technician update appears here</p>
        </section>

        <p className="auth-aside-footer">A calmer way to handle dorm repairs.</p>
      </aside>

      <main className="auth-main">
        <div className="auth-topline">
          <Link className="auth-back-link" to="/">
            <span aria-hidden="true">←</span> Back to requests
          </Link>
          <p>
            {isLogin ? 'New to DormFix?' : 'Already have an account?'}{' '}
            <Link to={isLogin ? '/register' : '/login'}>
              {isLogin ? 'Create an account' : 'Sign in'}
            </Link>
          </p>
        </div>
        <div className="auth-main-content">{children}</div>
        <p className="auth-main-footer">
          DormFix <span aria-hidden="true">·</span> FPT Dormitory Support
        </p>
      </main>
    </div>
  );
}
