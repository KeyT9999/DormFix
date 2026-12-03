import { z } from 'zod';
import { REQUEST_STATUSES } from './request-schema.js';

export const createCommentSchema = z.object({
  body: z
    .string({ required_error: 'Comment cannot be empty' })
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(1000, 'Comment must be at most 1000 characters'),
  status: z.enum(REQUEST_STATUSES).optional(),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
