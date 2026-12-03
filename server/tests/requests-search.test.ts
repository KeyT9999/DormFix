import { performance } from 'node:perf_hooks';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { resetDatabase } from './helpers/db.js';

describe('US-03 Filter and Search Requests', () => {
  beforeEach(async () => {
    await resetDatabase();

    const seedPayloads = Array.from({ length: 20 }, (_, idx) => {
      const isBlockA = idx < 10;
      const status =
        idx % 3 === 0 ? 'open' : idx % 3 === 1 ? 'in_progress' : 'resolved';
      const category = idx % 2 === 0 ? 'electrical' : 'plumbing';

      if (idx === 0) {
        return {
          title: 'Leaking AC unit',
          description: 'Water dripping onto desk',
          room: 'A-304',
          category: 'plumbing',
          priority: 'high',
          status: 'open',
          reporter: 'Lan',
        };
      }
      if (idx === 1) {
        return {
          title: 'Check outlet near A-304 hallway',
          description: 'Loose wall socket outside door',
          room: 'A-305',
          category: 'electrical',
          priority: 'medium',
          status: 'in_progress',
          reporter: 'Minh',
        };
      }
      if (idx === 2) {
        return {
          title: 'Shared Wi-Fi router drop',
          description: 'Affects rooms a-304 and a-306 every evening',
          room: 'A-306',
          category: 'internet',
          priority: 'high',
          status: 'resolved',
          reporter: 'Hoa',
        };
      }

      return {
        title: `General repair #${idx + 1}`,
        description: `Standard dorm issue number ${idx + 1}`,
        room: isBlockA ? `A-10${idx}` : `B-20${idx - 10}`,
        category,
        priority: 'medium',
        status,
        reporter: `Student ${idx + 1}`,
      };
    });

    await prisma.request.createMany({ data: seedPayloads });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('AC1: filters by status=open and returns only open requests with matching count', async () => {
    const res = await request(app).get('/api/requests?status=open');
    expect(res.status).toBe(200);
    const items = res.body as Array<{ status: string }>;

    expect(items.length).toBeGreaterThan(0);
    expect(items.every((item) => item.status === 'open')).toBe(true);

    const expectedOpenCount = await prisma.request.count({
      where: { status: 'open' },
    });
    expect(items).toHaveLength(expectedOpenCount);
  });

  it('AC2: searches 20 requests for "A-304" case-insensitively across room, title, and description in < 500 ms', async () => {
    const start = performance.now();
    const res = await request(app).get('/api/requests?q=a-304');
    const elapsedMs = performance.now() - start;

    expect(res.status).toBe(200);
    const matches = res.body as Array<{
      room: string;
      title: string;
      description: string;
    }>;

    expect(matches).toHaveLength(3);
    expect(
      matches.every((item) =>
        `${item.room} ${item.title} ${item.description}`
          .toLowerCase()
          .includes('a-304'),
      ),
    ).toBe(true);
    expect(elapsedMs).toBeLessThan(500);
  });

  it('supports combined status + category + keyword filters and rejects invalid status with 400', async () => {
    const combinedRes = await request(app).get(
      '/api/requests?status=open&category=plumbing&q=A-304',
    );
    expect(combinedRes.status).toBe(200);
    expect(combinedRes.body).toHaveLength(1);
    expect(combinedRes.body[0].room).toBe('A-304');

    const badRes = await request(app).get('/api/requests?status=invalid_state');
    expect(badRes.status).toBe(400);
    expect(badRes.body.error).toMatch(/invalid enum value|status/i);

    const longQueryRes = await request(app).get(
      `/api/requests?q=${'a'.repeat(101)}`,
    );
    expect(longQueryRes.status).toBe(400);
    expect(longQueryRes.body).toEqual({
      error: 'Search query must be at most 100 characters',
    });
  });
});
