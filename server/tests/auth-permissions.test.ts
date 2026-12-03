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

describe('US-02 Auth & Owner-Only Permissions', () => {
  let baseUrl = '';
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  const createdUserIds: number[] = [];
  const createdRequestIds: number[] = [];

  before(async () => {
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (createdRequestIds.length > 0) {
      await prisma.request.deleteMany({
        where: { id: { in: createdRequestIds } },
      });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await prisma.$disconnect();
  });

  it('AC1: registers a user with salted scrypt hash (never plaintext) and returns session token', async () => {
    const email = `student-a-${Date.now()}@fpt.edu.vn`;
    const plainPassword = 'secretPassword99';

    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Student A',
        email,
        password: plainPassword,
      }),
    });

    assert.equal(res.status, 201);
    const body = (await res.json()) as {
      token: string;
      user: Record<string, unknown>;
    };
    assert.ok(typeof body.token === 'string' && body.token.includes('.'));
    assert.equal(body.user.email, email);
    assert.equal('passwordHash' in body.user, false);

    const userId = body.user.id as number;
    createdUserIds.push(userId);

    // Verify salted hash directly in SQLite
    const dbUser = await prisma.user.findUnique({ where: { id: userId } });
    assert.ok(dbUser);
    assert.notEqual(dbUser.passwordHash, plainPassword);
    assert.ok(dbUser.passwordHash.includes(':'));
    assert.ok(!dbUser.passwordHash.includes(plainPassword));

    // Verify login works with the password and rejects wrong password
    const loginOk = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: plainPassword }),
    });
    assert.equal(loginOk.status, 200);

    const loginFail = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'wrongPassword123' }),
    });
    assert.equal(loginFail.status, 401);
  });

  it('rejects passwords shorter than 8 characters with HTTP 400', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Short Pass',
        email: `short-${Date.now()}@fpt.edu.vn`,
        password: '1234567',
      }),
    });

    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: string };
    assert.equal(body.error, 'Password must be at least 8 characters');
  });

  it('AC2: blocks Student B from PUT/DELETE on Student A request with HTTP 403 Forbidden and keeps record unchanged', async () => {
    const suffix = Date.now();
    const regA = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Student A',
        email: `owner-a-${suffix}@fpt.edu.vn`,
        password: 'password123',
      }),
    });
    const dataA = (await regA.json()) as {
      token: string;
      user: { id: number };
    };
    createdUserIds.push(dataA.user.id);

    const regB = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Student B',
        email: `other-b-${suffix}@fpt.edu.vn`,
        password: 'password123',
      }),
    });
    const dataB = (await regB.json()) as {
      token: string;
      user: { id: number };
    };
    createdUserIds.push(dataB.user.id);

    const regStaff = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Dorm Staff',
        email: `staff-${suffix}@fpt.edu.vn`,
        password: 'password123',
        role: 'staff',
      }),
    });
    const dataStaff = (await regStaff.json()) as {
      token: string;
      user: { id: number };
    };
    createdUserIds.push(dataStaff.user.id);

    // Student A creates a request
    const createRes = await fetch(`${baseUrl}/api/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${dataA.token}`,
      },
      body: JSON.stringify({
        title: 'Broken dorm locker',
        description: 'Locker hinge snapped off.',
        room: 'B-102',
        category: 'furniture',
        priority: 'medium',
        reporter: 'Student A',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as { id: number; title: string };
    createdRequestIds.push(created.id);

    // Student B tries PUT -> 403 Forbidden
    const putByB = await fetch(`${baseUrl}/api/requests/${created.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${dataB.token}`,
      },
      body: JSON.stringify({ title: 'Hijacked title' }),
    });
    assert.equal(putByB.status, 403);
    assert.deepEqual(await putByB.json(), { error: 'Forbidden' });

    // Student B tries DELETE -> 403 Forbidden
    const delByB = await fetch(`${baseUrl}/api/requests/${created.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${dataB.token}` },
    });
    assert.equal(delByB.status, 403);
    assert.deepEqual(await delByB.json(), { error: 'Forbidden' });

    // Confirm DB record is unchanged
    const verifyRes = await fetch(`${baseUrl}/api/requests/${created.id}`);
    assert.equal(verifyRes.status, 200);
    const verified = (await verifyRes.json()) as { title: string };
    assert.equal(verified.title, 'Broken dorm locker');

    // Dorm Staff CAN update the status
    const putByStaff = await fetch(`${baseUrl}/api/requests/${created.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${dataStaff.token}`,
      },
      body: JSON.stringify({ status: 'in_progress' }),
    });
    assert.equal(putByStaff.status, 200);
    const updatedByStaff = (await putByStaff.json()) as { status: string };
    assert.equal(updatedByStaff.status, 'in_progress');
  });
});
