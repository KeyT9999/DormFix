import { apiUrl } from '../lib/api-base';
import type { CreateCommentPayload, RequestComment } from '../types/comment';
import { getStoredToken } from './auth-api';

interface ApiErrorBody {
  error?: string;
}

async function parseError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as ApiErrorBody;
    if (typeof body.error === 'string' && body.error.trim().length > 0) {
      return body.error;
    }
  } catch {
    // Fallback when response is not JSON
  }
  return `Request failed (${res.status})`;
}

export async function fetchComments(
  requestId: number,
): Promise<RequestComment[]> {
  const res = await fetch(apiUrl(`/api/requests/${requestId}/comments`));
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as RequestComment[];
}

export async function postStaffComment(
  requestId: number,
  payload: CreateCommentPayload,
): Promise<RequestComment> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(apiUrl(`/api/requests/${requestId}/comments`), {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as RequestComment;
}
