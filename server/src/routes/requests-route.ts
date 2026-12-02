import { Router } from 'express';
import {
  createRequestSchema,
  formatZodError,
  requestIdParamSchema,
  requestQuerySchema,
  updateRequestSchema,
} from '../schemas/request-schema.js';
import {
  createRequest,
  deleteRequest,
  getRequestById,
  listRequests,
  updateRequest,
} from '../services/request-service.js';

export const requestsRouter = Router();

requestsRouter.get('/', async (req, res, next) => {
  try {
    const queryResult = requestQuerySchema.safeParse(req.query);
    if (!queryResult.success) {
      res.status(400).json({ error: formatZodError(queryResult.error) });
      return;
    }

    const items = await listRequests(queryResult.data.status);
    res.json(items);
  } catch (err) {
    next(err);
  }
});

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

requestsRouter.post('/', async (req, res, next) => {
  try {
    const bodyResult = createRequestSchema.safeParse(req.body);
    if (!bodyResult.success) {
      res.status(400).json({ error: formatZodError(bodyResult.error) });
      return;
    }

    const created = await createRequest(bodyResult.data);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

requestsRouter.put('/:id', async (req, res, next) => {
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

requestsRouter.delete('/:id', async (req, res, next) => {
  try {
    const idResult = requestIdParamSchema.safeParse(req.params.id);
    if (!idResult.success) {
      res.status(400).json({ error: formatZodError(idResult.error) });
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
