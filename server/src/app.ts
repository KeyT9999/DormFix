import cors from 'cors';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import { createRateLimiter } from './middleware/rate-limit.js';
import { securityHeaders } from './middleware/security-headers.js';
import { authRouter } from './routes/auth-route.js';
import { requestsRouter } from './routes/requests-route.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeaders);

  const clientOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: '32kb' }));

  const isTest = process.env.NODE_ENV === 'test';
  const authRateLimit = createRateLimiter({
    windowMs: 60_000,
    maxRequests: isTest ? 500 : 30,
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRateLimit, authRouter);
  app.use('/api/requests', requestsRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
      if (
        typeof err === 'object' &&
        err !== null &&
        'type' in err &&
        err.type === 'entity.too.large'
      ) {
        res.status(413).json({ error: 'Request payload too large' });
        return;
      }

      if (
        err instanceof SyntaxError &&
        'status' in err &&
        err.status === 400
      ) {
        res.status(400).json({ error: 'Invalid JSON payload' });
        return;
      }

      console.error('Unhandled server error:', err);
      res.status(500).json({ error: 'Internal server error' });
    },
  );

  return app;
}

export const app = createApp();
