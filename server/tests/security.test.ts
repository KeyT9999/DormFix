import express from 'express';
import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { createRateLimiter } from '../src/middleware/rate-limit.js';
import { resetDatabase } from './helpers/db.js';

describe('Lab 07 Security Hardening Regression Tests', () => {
  const originalLlmKey = process.env.LLM_API_KEY;
  const originalLlmUrl = process.env.LLM_API_URL;

  beforeEach(async () => {
    await resetDatabase();
  });

  afterEach(() => {
    if (originalLlmKey !== undefined) {
      process.env.LLM_API_KEY = originalLlmKey;
    } else {
      delete process.env.LLM_API_KEY;
    }
    if (originalLlmUrl !== undefined) {
      process.env.LLM_API_URL = originalLlmUrl;
    } else {
      delete process.env.LLM_API_URL;
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('Fix 1: prevents privilege escalation — ignores client-supplied role:"staff" and rejects wrong invite code', async () => {
    const attempt = await request(app).post('/api/auth/register').send({
      name: 'Attacker Student',
      email: 'attacker@fpt.edu.vn',
      password: 'password123',
      role: 'staff',
    });

    expect(attempt.status).toBe(201);
    expect(attempt.body.user.role).toBe('student');

    const badInvite = await request(app).post('/api/auth/register').send({
      name: 'Fake Staff',
      email: 'fake-staff@fpt.edu.vn',
      password: 'password123',
      staffInviteCode: 'wrong-code',
    });
    expect(badInvite.status).toBe(403);
    expect(badInvite.body).toEqual({ error: 'Invalid staff invite code' });
  });

  it('Fix 2: sends hardened HTTP security headers, removes X-Powered-By, and rejects >32kb payloads with 413', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
    expect(res.headers['content-security-policy']).toContain("default-src 'none'");

    const huge = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@b.com', password: 'x'.repeat(40_000) });
    expect(huge.status).toBe(413);
    expect(huge.body).toEqual({ error: 'Request payload too large' });
  });

  it('Fix 3: rate limiter returns HTTP 429 with Retry-After once window budget is exceeded', async () => {
    const limitedApp = express();
    limitedApp.use(createRateLimiter({ windowMs: 60_000, maxRequests: 2 }));
    limitedApp.get('/ping', (_req, res) => res.json({ ok: true }));

    expect((await request(limitedApp).get('/ping')).status).toBe(200);
    expect((await request(limitedApp).get('/ping')).status).toBe(200);

    const blocked = await request(limitedApp).get('/ping');
    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBeDefined();
    expect(blocked.body).toEqual({
      error: 'Too many requests; please try again later',
    });
  });

  it('Fix 4: rejects non-HTTPS LLM_API_URL to prevent cleartext LLM_API_KEY leakage', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Lan',
      email: 'lan-sec@fpt.edu.vn',
      password: 'password123',
    });
    const token = reg.body.token as string;

    process.env.LLM_API_KEY = 'secret-test-key';
    process.env.LLM_API_URL = 'http://insecure.example.com/v1/chat/completions';

    const res = await request(app)
      .post('/api/requests/triage')
      .set('Authorization', `Bearer ${token}`)
      .send({ description: 'Water is leaking from the ceiling rapidly' });

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      error: 'Auto-triage unavailable; please choose manually',
    });
  });
});
