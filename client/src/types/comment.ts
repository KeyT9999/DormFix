import type { RequestStatus } from './request';

export interface RequestComment {
  id: number;
  requestId: number;
  body: string;
  authorId: number;
  authorName: string;
  authorRole: string;
  createdAt: string;
}

export interface CreateCommentPayload {
  body: string;
  status?: RequestStatus;
}
