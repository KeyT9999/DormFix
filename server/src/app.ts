import crypto from 'node:crypto';
import cors from 'cors';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';
import { createRateLimiter } from './middleware/rate-limit.js';
import { securityHeaders } from './middleware/security-headers.js';
import { authRouter } from './routes/auth-route.js';
import { requestsRouter } from './routes/requests-route.js';

export interface CreateAppOptions {
  checkDb?: () => Promise<void>;
  registerExtraRoutes?: (app: express.Express) => void;
}

interface RequestWithId extends Request {
  requestId?: string;
}

const SAFE_REQUEST_ID_RE = /^[a-zA-Z0-9._-]{1,64}$/;

async function defaultCheckDb(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
}

function parseAllowedOrigins(): string[] {
  const raw = process.env.CLIENT_ORIGIN?.trim() || 'http://localhost:5173';
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  const checkDb = options.checkDb ?? defaultCheckDb;

  app.disable('x-powered-by');
  app.use(securityHeaders);

  // Attach requestId and emit 1 structured JSON log line per completed request
  app.use((req: RequestWithId, res: Response, next: NextFunction) => {
    const startNs = process.hrtime.bigint();
    const incomingId = req.header('x-request-id')?.trim();
    const requestId =
      incomingId && SAFE_REQUEST_ID_RE.test(incomingId)
        ? incomingId
        : crypto.randomUUID();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    res.on('finish', () => {
      const durationMs =
        Math.round(Number(process.hrtime.bigint() - startNs) / 1e4) / 100;
      logger.info({
        requestId,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs,
      });
    });

    next();
  });

  const allowedOrigins = parseAllowedOrigins();
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
    }),
  );
  app.use(express.json({ limit: '32kb' }));

  const isTest = process.env.NODE_ENV === 'test';
  const authRateLimit = createRateLimiter({
    windowMs: 60_000,
    maxRequests: isTest ? 500 : 30,
  });

  const healthHandler = async (_req: Request, res: Response): Promise<void> => {
    try {
      await checkDb();
      res.status(200).json({
        status: 'ok',
        db: 'ok',
        uptimeSeconds: Math.round(process.uptime()),
      });
    } catch (err) {
      logger.error({ err }, 'Health check failed: database unreachable');
      res.status(503).json({ status: 'error', db: 'unreachable' });
    }
  };

  app.get('/health', healthHandler);
  app.get('/api/health', healthHandler);

  app.use('/api/auth', authRateLimit, authRouter);
  app.use('/api/requests', requestsRouter);

  if (options.registerExtraRoutes) {
    options.registerExtraRoutes(app);
  }

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  app.use(
    (
      err: unknown,
      req: RequestWithId,
      res: Response,
      _next: NextFunction,
    ): void => {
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

      const requestId = req.requestId ?? 'unknown';
      logger.error(
        {
          err,
          requestId,
          method: req.method,
          path: req.originalUrl,
        },
        'Unhandled server error',
      );
      res.status(500).json({ error: 'Internal error', requestId });
    },
  );

  return app;
}

export const app = createApp();
