import cors from 'cors';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import { authRouter } from './routes/auth-route.js';
import { requestsRouter } from './routes/requests-route.js';

export function createApp() {
  const app = express();

  const clientOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/requests', requestsRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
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
