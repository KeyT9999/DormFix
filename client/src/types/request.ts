export type RequestCategory =
  | 'electrical'
  | 'plumbing'
  | 'furniture'
  | 'internet'
  | 'other';

export type RequestPriority = 'low' | 'medium' | 'high' | 'urgent';

export type RequestStatus = 'open' | 'in_progress' | 'resolved';

export interface MaintenanceRequest {
  id: number;
  title: string;
  description: string;
  room: string;
  category: RequestCategory;
  priority: RequestPriority;
  status: RequestStatus;
  reporter: string;
  ownerId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRequestPayload {
  title: string;
  description: string;
  room: string;
  category: RequestCategory;
  priority: RequestPriority;
  reporter: string;
}

export interface UpdateRequestPayload extends Partial<CreateRequestPayload> {
  status?: RequestStatus;
}

export interface TriageSuggestion {
  category: RequestCategory;
  priority: RequestPriority;
  reason: string;
  source: 'llm' | 'heuristic';
}

export interface RequestSummary {
  open: number;
  inProgress: number;
  resolved: number;
  urgent: number;
  total: number;
}

export const CATEGORY_OPTIONS: ReadonlyArray<{
  value: RequestCategory;
  label: string;
}> = [
  { value: 'electrical', label: 'Electrical' },
  { value: 'plumbing', label: 'Plumbing & AC' },
  { value: 'furniture', label: 'Furniture' },
  { value: 'internet', label: 'Wi-Fi / Internet' },
  { value: 'other', label: 'Other' },
];

export const PRIORITY_OPTIONS: ReadonlyArray<{
  value: RequestPriority;
  label: string;
}> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export const STATUS_OPTIONS: ReadonlyArray<{
  value: RequestStatus;
  label: string;
}> = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
];
