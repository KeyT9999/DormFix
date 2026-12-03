import { Router } from 'express';
import {
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth-middleware.js';
import { createRateLimiter } from '../middleware/rate-limit.js';
import { createCommentSchema } from '../schemas/comment-schema.js';
import {
  createRequestSchema,
  formatZodError,
  requestIdParamSchema,
  requestQuerySchema,
  updateRequestSchema,
} from '../schemas/request-schema.js';
import { triageRequestSchema } from '../schemas/triage-schema.js';
import {
  addStaffComment,
  listCommentsByRequestId,
} from '../services/comment-service.js';
import {
  createRequest,
  deleteRequest,
  getRequestById,
  getRequestSummary,
  listRequests,
  updateRequest,
} from '../services/request-service.js';
import {
  TriageUnavailableError,
  triageRequestDescription,
} from '../services/triage-service.js';

export const requestsRouter = Router();

const triageRateLimit = createRateLimiter({
  windowMs: 60_000,
  maxRequests: process.env.NODE_ENV === 'test' ? 500 : 15,
});

requestsRouter.get('/', async (req, res, next) => {
  try {
    const queryResult = requestQuerySchema.safeParse(req.query);
    if (!queryResult.success) {
      res.status(400).json({ error: formatZodError(queryResult.error) });
      return;
    }

    const items = await listRequests(queryResult.data);
    res.json(items);
  } catch (err) {
    next(err);
  }
});

requestsRouter.get('/summary', async (_req, res, next) => {
  try {
    const summary = await getRequestSummary();
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

requestsRouter.post(
  '/triage',
  triageRateLimit,
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = triageRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: formatZodError(parsed.error) });
        return;
      }

      const suggestion = await triageRequestDescription(
        parsed.data.description,
      );
      res.json(suggestion);
    } catch (err) {
      if (err instanceof TriageUnavailableError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      next(err);
    }
  },
);

requestsRouter.get('/:id', async (req, res, next) => {
  try {
    const idResult = requestIdParamSchema.safeParse(req.params.id);
    if (!idResult.success) {
      res.status(400).json({ error: formatZodError(idResult.error) });
      return;
    }

    const item = await getRequestById(idResult.data);
    if (!item) {
      res.status(404).json({ error: 'Request not found' });
      return;
    }

    res.json(item);
  } catch (err) {
    next(err);
  }
});

function canModifyRequest(
  existingOwnerId: number | null,
  user: NonNullable<AuthenticatedRequest['user']>,
): boolean {
  return user.role === 'staff' || existingOwnerId === user.id;
}

requestsRouter.post('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const bodyResult = createRequestSchema.safeParse(req.body);
    if (!bodyResult.success) {
      res.status(400).json({ error: formatZodError(bodyResult.error) });
      return;
    }

    const created = await createRequest(bodyResult.data, req.user!.id);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

requestsRouter.put('/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const idResult = requestIdParamSchema.safeParse(req.params.id);
    if (!idResult.success) {
      res.status(400).json({ error: formatZodError(idResult.error) });
      return;
    }

    const bodyResult = updateRequestSchema.safeParse(req.body);
    if (!bodyResult.success) {
      res.status(400).json({ error: formatZodError(bodyResult.error) });
      return;
    }

    const existing = await getRequestById(idResult.data);
    if (!existing) {
      res.status(404).json({ error: 'Request not found' });
      return;
    }

    if (!canModifyRequest(existing.ownerId, req.user!)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const updated = await updateRequest(idResult.data, bodyResult.data);
    if (!updated) {
      res.status(404).json({ error: 'Request not found' });
      return;
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

requestsRouter.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const idResult = requestIdParamSchema.safeParse(req.params.id);
    if (!idResult.success) {
      res.status(400).json({ error: formatZodError(idResult.error) });
      return;
    }

    const existing = await getRequestById(idResult.data);
    if (!existing) {
      res.status(404).json({ error: 'Request not found' });
      return;
    }

    if (!canModifyRequest(existing.ownerId, req.user!)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const deleted = await deleteRequest(idResult.data);
    if (!deleted) {
      res.status(404).json({ error: 'Request not found' });
      return;
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

requestsRouter.get('/:id/comments', async (req, res, next) => {
  try {
    const idResult = requestIdParamSchema.safeParse(req.params.id);
    if (!idResult.success) {
      res.status(400).json({ error: formatZodError(idResult.error) });
      return;
    }

    const comments = await listCommentsByRequestId(idResult.data);
    if (!comments) {
      res.status(404).json({ error: 'Request not found' });
      return;
    }

    res.json(comments);
  } catch (err) {
    next(err);
  }
});

requestsRouter.post(
  '/:id/comments',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (req.user?.role !== 'staff') {
        res
          .status(403)
          .json({ error: 'Only Dorm Staff can post resolution notes' });
        return;
      }

      const idResult = requestIdParamSchema.safeParse(req.params.id);
      if (!idResult.success) {
        res.status(400).json({ error: formatZodError(idResult.error) });
        return;
      }

      const bodyResult = createCommentSchema.safeParse(req.body);
      if (!bodyResult.success) {
        res.status(400).json({ error: formatZodError(bodyResult.error) });
        return;
      }

      const created = await addStaffComment(
        idResult.data,
        req.user.id,
        bodyResult.data,
      );
      if (!created) {
        res.status(404).json({ error: 'Request not found' });
        return;
      }

      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  },
);
