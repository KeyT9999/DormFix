import type { NextFunction, Request, Response } from 'express';
import { verifySessionToken } from '../lib/auth-crypto.js';
import { getSafeUserById, type SafeUser } from '../services/auth-service.js';

export interface AuthenticatedRequest extends Request {
  user?: SafeUser;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = req.header('authorization');
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    const payload = verifySessionToken(token);
    if (!payload) {
      res.status(401).json({ error: 'Invalid or expired session token' });
      return;
    }

    const user = await getSafeUserById(payload.sub);
    if (!user) {
      res.status(401).json({ error: 'Invalid or expired session token' });
      return;
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}
