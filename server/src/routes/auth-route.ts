import { Router } from 'express';
import {
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth-middleware.js';
import { loginSchema, registerSchema } from '../schemas/auth-schema.js';
import { formatZodError } from '../schemas/request-schema.js';
import {
  AuthServiceError,
  loginUser,
  registerUser,
} from '../services/auth-service.js';

export const authRouter = Router();

authRouter.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }

    const result = await registerUser(parsed.data);
    res.status(201).json(result);
  } catch (err) {
    if (err instanceof AuthServiceError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }

    const result = await loginUser(parsed.data);
    res.json(result);
  } catch (err) {
    if (err instanceof AuthServiceError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    next(err);
  }
});

authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});
