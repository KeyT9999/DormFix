import { z } from 'zod';

export const REQUEST_CATEGORIES = [
  'electrical',
  'plumbing',
  'furniture',
  'internet',
  'other',
] as const;

export const REQUEST_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

export const REQUEST_STATUSES = ['open', 'in_progress', 'resolved'] as const;

export const createRequestSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(1, 'Title is required')
    .min(3, 'Title must be at least 3 characters')
    .max(100, 'Title must be at most 100 characters'),
  description: z
    .string({ required_error: 'Description is required' })
    .trim()
    .min(1, 'Description is required')
    .max(1000, 'Description must be at most 1000 characters'),
  room: z
    .string({ required_error: 'Room is required' })
    .trim()
    .min(2, 'Room must be at least 2 characters')
    .max(20, 'Room must be at most 20 characters'),
  category: z.enum(REQUEST_CATEGORIES, {
    errorMap: () => ({
      message: `Category must be one of: ${REQUEST_CATEGORIES.join(', ')}`,
    }),
  }),
  priority: z
    .enum(REQUEST_PRIORITIES, {
      errorMap: () => ({
        message: `Priority must be one of: ${REQUEST_PRIORITIES.join(', ')}`,
      }),
    })
    .default('medium'),
  reporter: z
    .string({ required_error: 'Reporter name is required' })
    .trim()
    .min(2, 'Reporter name must be at least 2 characters')
    .max(60, 'Reporter name must be at most 60 characters'),
});

export const updateRequestSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Title is required')
      .min(3, 'Title must be at least 3 characters')
      .max(100, 'Title must be at most 100 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .min(1, 'Description is required')
      .max(1000, 'Description must be at most 1000 characters')
      .optional(),
    room: z
      .string()
      .trim()
      .min(2, 'Room must be at least 2 characters')
      .max(20, 'Room must be at most 20 characters')
      .optional(),
    category: z
      .enum(REQUEST_CATEGORIES, {
        errorMap: () => ({
          message: `Category must be one of: ${REQUEST_CATEGORIES.join(', ')}`,
        }),
      })
      .optional(),
    priority: z
      .enum(REQUEST_PRIORITIES, {
        errorMap: () => ({
          message: `Priority must be one of: ${REQUEST_PRIORITIES.join(', ')}`,
        }),
      })
      .optional(),
    status: z
      .enum(REQUEST_STATUSES, {
        errorMap: () => ({
          message: `Status must be one of: ${REQUEST_STATUSES.join(', ')}`,
        }),
      })
      .optional(),
    reporter: z
      .string()
      .trim()
      .min(2, 'Reporter name must be at least 2 characters')
      .max(60, 'Reporter name must be at most 60 characters')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required to update a request',
  });

export const requestIdParamSchema = z.coerce
  .number({ invalid_type_error: 'Invalid request ID' })
  .int('Invalid request ID')
  .positive('Invalid request ID');

export const requestQuerySchema = z.object({
  status: z.enum(REQUEST_STATUSES).optional(),
  category: z.enum(REQUEST_CATEGORIES).optional(),
  q: z
    .string()
    .trim()
    .max(100, 'Search query must be at most 100 characters')
    .optional(),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export type RequestCategory = (typeof REQUEST_CATEGORIES)[number];
export type RequestQueryFilters = z.infer<typeof requestQuerySchema>;

export function formatZodError(error: z.ZodError): string {
  const firstIssue = error.issues[0];
  return firstIssue?.message ?? 'Invalid request payload';
}
