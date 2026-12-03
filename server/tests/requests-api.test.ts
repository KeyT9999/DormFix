import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
process.env.AUTH_SECRET ??= 'test-only-auth-secret-minimum-32-characters';

import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

describe('Requests CRUD API', () => {
  let baseUrl = '';
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  let authToken = '';
  let testUserId = 0;
  const createdIds: number[] = [];

  before(async () => {
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });

    const uniqueEmail = `crud-${Date.now()}@fpt.edu.vn`;
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Lan Nguyen',
        email: uniqueEmail,
        password: 'password123',
      }),
    });
    assert.equal(regRes.status, 201);
    const regBody = (await regRes.json()) as {
      token: string;
      user: { id: number };
    };
    authToken = regBody.token;
    testUserId = regBody.user.id;
  });

  after(async () => {
    if (createdIds.length > 0) {
      await prisma.request.deleteMany({ where: { id: { in: createdIds } } });
    }
    if (testUserId > 0) {
      await prisma.user.deleteMany({ where: { id: testUserId } });
    }
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await prisma.$disconnect();
  });

  it('rejects unauthenticated POST with HTTP 401', async () => {
    const res = await fetch(`${baseUrl}/api/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Broken fan',
        description: 'Ceiling fan not spinning',
        room: 'A-304',
        category: 'electrical',
        priority: 'medium',
        reporter: 'Lan',
      }),
    });

    assert.equal(res.status, 401);
    const body = (await res.json()) as { error: string };
    assert.equal(body.error, 'Authentication required');
  });

  it('rejects empty title with HTTP 400 and { error }', async () => {
    const res = await fetch(`${baseUrl}/api/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        title: '   ',
        description: 'AC leaking water',
        room: 'A-304',
        category: 'plumbing',
        priority: 'high',
        reporter: 'Lan',
      }),
    });

    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: string };
    assert.equal(body.error, 'Title is required');
  });

  it('creates, reads, lists, updates, and deletes a Request as owner', async () => {
    // 1. CREATE
    const createRes = await fetch(`${baseUrl}/api/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        title: 'Leaking air conditioner',
        description: 'Water dripping onto study desk since last night.',
        room: 'A-304',
        category: 'plumbing',
        priority: 'high',
        reporter: 'Lan Nguyen',
      }),
    });

    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as {
      id: number;
      title: string;
      status: string;
      room: string;
      ownerId: number;
    };
    createdIds.push(created.id);
    assert.equal(created.title, 'Leaking air conditioner');
    assert.equal(created.status, 'open');
    assert.equal(created.room, 'A-304');
    assert.equal(created.ownerId, testUserId);

    // 2. LIST
    const listRes = await fetch(`${baseUrl}/api/requests`);
    assert.equal(listRes.status, 200);
    const list = (await listRes.json()) as Array<{ id: number }>;
    assert.ok(list.some((item) => item.id === created.id));

    // 3. GET BY ID
    const getRes = await fetch(`${baseUrl}/api/requests/${created.id}`);
    assert.equal(getRes.status, 200);
    const fetched = (await getRes.json()) as { id: number; title: string };
    assert.equal(fetched.id, created.id);

    // 4. UPDATE
    const putRes = await fetch(`${baseUrl}/api/requests/${created.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        status: 'in_progress',
        priority: 'urgent',
      }),
    });
    assert.equal(putRes.status, 200);
    const updated = (await putRes.json()) as {
      status: string;
      priority: string;
    };
    assert.equal(updated.status, 'in_progress');
    assert.equal(updated.priority, 'urgent');

    // 5. DELETE
    const delRes = await fetch(`${baseUrl}/api/requests/${created.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(delRes.status, 204);

    // 6. CONFIRM GONE
    const afterDeleteRes = await fetch(`${baseUrl}/api/requests/${created.id}`);
    assert.equal(afterDeleteRes.status, 404);
    const notFoundBody = (await afterDeleteRes.json()) as { error: string };
    assert.equal(notFoundBody.error, 'Request not found');
  });

  it('returns HTTP 400 for non-numeric ID', async () => {
    const res = await fetch(`${baseUrl}/api/requests/abc`);
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: string };
    assert.equal(body.error, 'Invalid request ID');
  });
});
