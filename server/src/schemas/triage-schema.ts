import { z } from 'zod';
import { REQUEST_CATEGORIES, REQUEST_PRIORITIES } from './request-schema.js';

export const triageRequestSchema = z.object({
  description: z
    .string({
      required_error:
        'Description must be at least 5 characters for auto-triage',
    })
    .trim()
    .min(5, 'Description must be at least 5 characters for auto-triage')
    .max(1000, 'Description must be at most 1000 characters'),
});

export const triageLlmResponseSchema = z.object({
  category: z.enum(REQUEST_CATEGORIES),
  priority: z.enum(REQUEST_PRIORITIES),
  reason: z.string().trim().min(1).max(240),
});

export type TriageRequestInput = z.infer<typeof triageRequestSchema>;
export type TriageCategory = (typeof REQUEST_CATEGORIES)[number];
export type TriagePriority = (typeof REQUEST_PRIORITIES)[number];
