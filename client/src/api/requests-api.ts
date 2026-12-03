import type {
  CreateRequestPayload,
  MaintenanceRequest,
  RequestStatus,
  UpdateRequestPayload,
} from '../types/request';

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
    // Fallback to HTTP status text when response is not JSON
  }
  return `Request failed (${res.status})`;
}

export async function fetchRequests(
  status?: RequestStatus,
): Promise<MaintenanceRequest[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const res = await fetch(`/api/requests${query}`);
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as MaintenanceRequest[];
}

import { getStoredToken } from './auth-api';

function buildAuthHeaders(includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function createRequest(
  payload: CreateRequestPayload,
): Promise<MaintenanceRequest> {
  const res = await fetch('/api/requests', {
    method: 'POST',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as MaintenanceRequest;
}

export async function updateRequest(
  id: number,
  payload: UpdateRequestPayload,
): Promise<MaintenanceRequest> {
  const res = await fetch(`/api/requests/${id}`, {
    method: 'PUT',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as MaintenanceRequest;
}

export async function deleteRequest(id: number): Promise<void> {
  const res = await fetch(`/api/requests/${id}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  });
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
}
