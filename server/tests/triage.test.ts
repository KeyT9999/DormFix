import { performance } from 'node:perf_hooks';
import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { resetDatabase } from './helpers/db.js';

describe('US-05 AI-Assisted Triage Suggestion (POST /api/requests/triage)', () => {
  let studentToken = '';
  const originalLlmKey = process.env.LLM_API_KEY;
  const originalLlmUrl = process.env.LLM_API_URL;

  beforeEach(async () => {
    await resetDatabase();
    delete process.env.LLM_API_KEY;
    delete process.env.LLM_API_URL;

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Lan Resident',
      email: 'lan-triage@fpt.edu.vn',
      password: 'password123',
    });
    expect(reg.status).toBe(201);
    studentToken = reg.body.token as string;
  });

  afterEach(() => {
    vi.restoreAllMocks();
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

  it('rejects unauthenticated triage requests with HTTP 401', async () => {
    const res = await request(app).post('/api/requests/triage').send({
      description: 'Water is leaking rapidly from the ceiling above my desk',
    });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Authentication required' });
  });

  it('rejects empty or too-short descriptions with HTTP 400', async () => {
    const res = await request(app)
      .post('/api/requests/triage')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ description: 'hi' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: 'Description must be at least 5 characters for auto-triage',
    });
  });

  it('AC1: classifies urgent ceiling water leak as plumbing + urgent within 5 seconds', async () => {
    const start = performance.now();
    const res = await request(app)
      .post('/api/requests/triage')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        description: 'Water is leaking rapidly from the ceiling above my desk',
      });
    const elapsedMs = performance.now() - start;

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      category: 'plumbing',
      priority: 'urgent',
      source: 'heuristic',
    });
    expect(typeof res.body.reason).toBe('string');
    expect((res.body.reason as string).length).toBeGreaterThan(0);
    expect(elapsedMs).toBeLessThan(5000);
  });

  it('AC1 (LLM mode): parses and validates JSON suggestion returned by external LLM API', async () => {
    process.env.LLM_API_KEY = 'test-llm-key';
    process.env.LLM_API_URL = 'https://mock-llm.local/v1/chat/completions';

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  category: 'electrical',
                  priority: 'urgent',
                  reason: 'Exposed electrical sparks are an immediate fire hazard.',
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const res = await request(app)
      .post('/api/requests/triage')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        description: 'Electrical sparks coming out of the wall socket by my bed',
      });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      category: 'electrical',
      priority: 'urgent',
      reason: 'Exposed electrical sparks are an immediate fire hazard.',
      source: 'llm',
    });
  });

  it('AC2: returns HTTP 503 with exact non-blocking message when external LLM API times out or errors', async () => {
    process.env.LLM_API_KEY = 'test-llm-key';
    process.env.LLM_API_URL = 'https://mock-llm.local/v1/chat/completions';

    // 1. Upstream timeout / AbortError
    const abortErr = new Error('Request timed out');
    abortErr.name = 'AbortError';
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(abortErr);

    const timeoutRes = await request(app)
      .post('/api/requests/triage')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        description: 'Water is leaking rapidly from the ceiling above my desk',
      });

    expect(timeoutRes.status).toBe(503);
    expect(timeoutRes.body).toEqual({
      error: 'Auto-triage unavailable; please choose manually',
    });

    // 2. Upstream HTTP 500 error
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('upstream failure', { status: 500 }),
    );

    const errRes = await request(app)
      .post('/api/requests/triage')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        description: 'Water is leaking rapidly from the ceiling above my desk',
      });

    expect(errRes.status).toBe(503);
    expect(errRes.body).toEqual({
      error: 'Auto-triage unavailable; please choose manually',
    });

    // 3. Invalid / hallucinated category from LLM JSON
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  category: 'spaceship_repair',
                  priority: 'urgent',
                  reason: 'Hallucinated category',
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const invalidLlmRes = await request(app)
      .post('/api/requests/triage')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        description: 'Water is leaking rapidly from the ceiling above my desk',
      });

    expect(invalidLlmRes.status).toBe(503);
    expect(invalidLlmRes.body).toEqual({
      error: 'Auto-triage unavailable; please choose manually',
    });
  });

  it('handles regex word-boundary edge cases and markdown-fenced LLM JSON', async () => {
    const sparkFan = await request(app)
      .post('/api/requests/triage')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ description: 'Ceiling fan is sparking loudly' });
    expect(sparkFan.status).toBe(200);
    expect(sparkFan.body).toMatchObject({
      category: 'electrical',
      priority: 'urgent',
    });

    const looseChair = await request(app)
      .post('/api/requests/triage')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ description: 'My desk chair is slightly loose' });
    expect(looseChair.status).toBe(200);
    expect(looseChair.body).toMatchObject({
      category: 'furniture',
      priority: 'low',
    });

    const slantedDesk = await request(app)
      .post('/api/requests/triage')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ description: 'My study desk is slanted on one side' });
    expect(slantedDesk.status).toBe(200);
    expect(slantedDesk.body.category).toBe('furniture');

    const tooLong = await request(app)
      .post('/api/requests/triage')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ description: 'x'.repeat(1001) });
    expect(tooLong.status).toBe(400);
    expect(tooLong.body).toEqual({
      error: 'Description must be at most 1000 characters',
    });

    // Markdown-fenced JSON response from LLM
    process.env.LLM_API_KEY = 'test-llm-key';
    process.env.LLM_API_URL = 'https://mock-llm.local/v1/chat/completions';
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  '```json\n{"category":"internet","priority":"high","reason":"Room router offline."}\n```',
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const fencedRes = await request(app)
      .post('/api/requests/triage')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ description: 'Room Wi-Fi router has no signal since morning' });
    expect(fencedRes.status).toBe(200);
    expect(fencedRes.body).toEqual({
      category: 'internet',
      priority: 'high',
      reason: 'Room router offline.',
      source: 'llm',
    });
  });
});
