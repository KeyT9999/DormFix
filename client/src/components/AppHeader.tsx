import { Link, NavLink } from 'react-router';
import type { AuthUser } from '../types/auth';

interface AppHeaderProps {
  currentUser: AuthUser | null;
  onSignOut: () => void;
}

export function AppHeader({ currentUser, onSignOut }: AppHeaderProps) {
  const initials = currentUser
    ? currentUser.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('')
    : '';

  return (
    <header className="app-topbar">
      <div className="app-topbar-main">
        <Link className="app-brand" to="/" aria-label="DormFix home">
          <span className="app-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M5 14.2 16 5l11 9.2v12H5v-12Z" />
              <path d="M12 26.2v-8h8v8M11 13h.01M21 13h.01" />
            </svg>
          </span>
          <span>DormFix</span>
        </Link>

        <nav className="primary-nav" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `primary-nav-link${isActive ? ' is-active' : ''}`
            }
          >
            Requests
          </NavLink>
        </nav>
      </div>

      <div className="app-topbar-actions">
        {currentUser ? (
          <>
            <div className="account-chip">
              <span className="account-avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="account-copy">
                <strong>{currentUser.name}</strong>
                <span>
                  {currentUser.role === 'staff' ? 'Dorm staff' : 'Student'}
                </span>
              </span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onSignOut}
            >
              Sign out
            </button>
          </>
        ) : (
          <>
            <Link className="btn btn-secondary btn-sm" to="/login">
              Sign in
            </Link>
            <Link className="btn btn-primary btn-sm" to="/register">
              Create account
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
