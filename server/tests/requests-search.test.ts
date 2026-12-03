import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

describe('US-03 Filter and Search Requests', () => {
  let baseUrl = '';
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  const seededIds: number[] = [];
  const runTag = `us03-${Date.now()}`;

  before(async () => {
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });

    // Seed 20 requests across blocks A and B with varied statuses and categories
    const seedPayloads = Array.from({ length: 20 }, (_, idx) => {
      const isBlockA = idx < 10;
      const status =
        idx % 3 === 0 ? 'open' : idx % 3 === 1 ? 'in_progress' : 'resolved';
      const category =
        idx % 2 === 0 ? 'electrical' : 'plumbing';

      if (idx === 0) {
        return {
          title: `Leaking AC unit (${runTag})`,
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
          title: `Check outlet near A-304 hallway (${runTag})`,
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
          title: `Shared Wi-Fi router drop (${runTag})`,
          description: 'Affects rooms a-304 and a-306 every evening',
          room: 'A-306',
          category: 'internet',
          priority: 'high',
          status: 'resolved',
          reporter: 'Hoa',
        };
      }

      return {
        title: `General repair #${idx + 1} (${runTag})`,
        description: `Standard dorm issue number ${idx + 1}`,
        room: isBlockA ? `A-10${idx}` : `B-20${idx - 10}`,
        category,
        priority: 'medium',
        status,
        reporter: `Student ${idx + 1}`,
      };
    });

    for (const data of seedPayloads) {
      const row = await prisma.request.create({ data });
      seededIds.push(row.id);
    }
  });

  after(async () => {
    if (seededIds.length > 0) {
      await prisma.request.deleteMany({ where: { id: { in: seededIds } } });
    }
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await prisma.$disconnect();
  });

  it('AC1: filters by status=open and returns only open requests with matching count', async () => {
    const res = await fetch(
      `${baseUrl}/api/requests?status=open&q=${encodeURIComponent(runTag)}`,
    );
    assert.equal(res.status, 200);
    const items = (await res.json()) as Array<{ id: number; status: string }>;

    assert.ok(items.length > 0);
    assert.ok(items.every((item) => item.status === 'open'));

    const expectedOpenCount = await prisma.request.count({
      where: { id: { in: seededIds }, status: 'open' },
    });
    assert.equal(items.length, expectedOpenCount);
  });

  it('AC2: searches 20 requests for "A-304" case-insensitively across room, title, and description in < 500 ms', async () => {
    const start = performance.now();
    const res = await fetch(`${baseUrl}/api/requests?q=a-304`);
    const elapsedMs = performance.now() - start;

    assert.equal(res.status, 200);
    const allMatches = (await res.json()) as Array<{
      id: number;
      room: string;
      title: string;
      description: string;
    }>;

    // Filter to rows seeded in this test run to isolate from any pre-existing local data
    const matches = allMatches.filter((item) => seededIds.includes(item.id));
    assert.equal(matches.length, 3);
    assert.ok(
      matches.every((item) =>
        `${item.room} ${item.title} ${item.description}`
          .toLowerCase()
          .includes('a-304'),
      ),
    );
    assert.ok(
      elapsedMs < 500,
      `Expected search latency < 500ms, got ${elapsedMs.toFixed(1)}ms`,
    );
  });

  it('supports combined status + category + keyword filters and rejects invalid status with 400', async () => {
    const combinedRes = await fetch(
      `${baseUrl}/api/requests?status=open&category=plumbing&q=A-304`,
    );
    assert.equal(combinedRes.status, 200);
    const combined = (await combinedRes.json()) as Array<{
      id: number;
      room: string;
      status: string;
      category: string;
    }>;
    const seededCombined = combined.filter((item) =>
      seededIds.includes(item.id),
    );
    assert.equal(seededCombined.length, 1);
    assert.equal(seededCombined[0]?.room, 'A-304');

    const badRes = await fetch(`${baseUrl}/api/requests?status=invalid_state`);
    assert.equal(badRes.status, 400);
    const badBody = (await badRes.json()) as { error: string };
    assert.ok(typeof badBody.error === 'string' && badBody.error.length > 0);
  });
});
