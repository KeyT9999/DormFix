import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { app, createApp } from '../src/app.js';
import { validateEnv } from '../src/lib/env.js';
import { prisma } from '../src/lib/prisma.js';

describe('Lab 09 Production Health Check, Request ID, Error Contract & Fail-Fast Env', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('GET /health and /api/health return 200 with db:"ok" and X-Request-Id header', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.body).toMatchObject({
      status: 'ok',
      db: 'ok',
      uptimeSeconds: expect.any(Number),
    });

    const apiRes = await request(app)
      .get('/api/health')
      .set('X-Request-Id', 'req-custom-123');
    expect(apiRes.status).toBe(200);
    expect(apiRes.headers['x-request-id']).toBe('req-custom-123');
  });

  it('GET /health returns HTTP 503 when database is unreachable', async () => {
    const brokenApp = createApp({
      checkDb: async () => {
        throw new Error('ECONNREFUSED postgres:5432');
      },
    });

    const res = await request(brokenApp).get('/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      status: 'error',
      db: 'unreachable',
    });
  });

  it('returns { error: "Internal error", requestId } on 500 without leaking stack traces', async () => {
    const faultyApp = createApp({
      checkDb: async () => undefined,
      registerExtraRoutes: (instance) => {
        instance.get('/api/__boom', () => {
          throw new Error('Sensitive internal DB password leaked in stack');
        });
      },
    });

    const boom = await request(faultyApp)
      .get('/api/__boom')
      .set('X-Request-Id', 'trace-boom-42');
    expect(boom.status).toBe(500);
    expect(boom.headers['x-request-id']).toBe('trace-boom-42');
    expect(boom.body).toEqual({
      error: 'Internal error',
      requestId: 'trace-boom-42',
    });
    expect(JSON.stringify(boom.body)).not.toContain('Sensitive internal DB');
    expect(JSON.stringify(boom.body)).not.toContain('at ');

    // Also verify 404 returns clean JSON and rejects unsafe X-Request-Id characters
    const missing = await request(faultyApp)
      .get('/api/does-not-exist')
      .set('X-Request-Id', 'bad id with spaces!');
    expect(missing.status).toBe(404);
    expect(missing.headers['x-request-id']).toBeTruthy();
    expect(missing.headers['x-request-id']).not.toBe('bad id with spaces!');
    expect(missing.body).toEqual({ error: 'Route not found' });
  });

  it('validateEnv() fails fast with clear message when required vars are missing', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL.*AUTH_SECRET/);

    const valid = validateEnv({
      DATABASE_URL: 'postgresql://user:pass@host/db',
      AUTH_SECRET: 'a-very-long-production-secret-key',
      PORT: '4000',
      CLIENT_ORIGIN: 'https://dormfix.vercel.app,http://localhost:5173',
    });
    expect(valid.port).toBe(4000);
    expect(valid.clientOrigins).toEqual([
      'https://dormfix.vercel.app',
      'http://localhost:5173',
    ]);
  });
});
