import { apiUrl } from '../lib/api-base';
import type {
  CreateRequestPayload,
  MaintenanceRequest,
  RequestCategory,
  RequestStatus,
  RequestSummary,
  TriageSuggestion,
  UpdateRequestPayload,
} from '../types/request';
import { getStoredToken } from './auth-api';

export interface RequestSearchFilters {
  status?: RequestStatus;
  category?: RequestCategory;
  q?: string;
}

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
  filters: RequestSearchFilters = {},
): Promise<MaintenanceRequest[]> {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.category) params.set('category', filters.category);
  const cleanQuery = filters.q?.trim();
  if (cleanQuery) params.set('q', cleanQuery);

  const queryString = params.toString();
  const res = await fetch(
    apiUrl(queryString ? `/api/requests?${queryString}` : '/api/requests'),
  );
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as MaintenanceRequest[];
}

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
  const res = await fetch(apiUrl('/api/requests'), {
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
  const res = await fetch(apiUrl(`/api/requests/${id}`), {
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
  const res = await fetch(apiUrl(`/api/requests/${id}`), {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  });
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
}

export async function fetchRequestSummary(): Promise<RequestSummary> {
  const res = await fetch(apiUrl('/api/requests/summary'));
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as RequestSummary;
}

export async function suggestTriage(
  description: string,
): Promise<TriageSuggestion> {
  const res = await fetch(apiUrl('/api/requests/triage'), {
    method: 'POST',
    headers: buildAuthHeaders(true),
    body: JSON.stringify({ description }),
  });
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as TriageSuggestion;
}
