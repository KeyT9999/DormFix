import { apiUrl } from '../lib/api-base';
import type {
  AuthResponse,
  AuthUser,
  LoginPayload,
  RegisterPayload,
} from '../types/auth';

const TOKEN_STORAGE_KEY = 'dormfix.session-token.v1';

interface ApiErrorBody {
  error?: string;
}

async function parseAuthError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as ApiErrorBody;
    if (typeof body.error === 'string' && body.error.trim().length > 0) {
      return body.error;
    }
  } catch {
    // Fallback when response is not JSON
  }
  return `Authentication request failed (${res.status})`;
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

export async function registerAccount(
  payload: RegisterPayload,
): Promise<AuthResponse> {
  const res = await fetch(apiUrl('/api/auth/register'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseAuthError(res));
  }
  return (await res.json()) as AuthResponse;
}

export async function loginAccount(
  payload: LoginPayload,
): Promise<AuthResponse> {
  const res = await fetch(apiUrl('/api/auth/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseAuthError(res));
  }
  return (await res.json()) as AuthResponse;
}

export async function fetchCurrentUser(token: string): Promise<AuthUser> {
  const res = await fetch(apiUrl('/api/auth/me'), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(await parseAuthError(res));
  }
  const body = (await res.json()) as { user: AuthUser };
  return body.user;
}
