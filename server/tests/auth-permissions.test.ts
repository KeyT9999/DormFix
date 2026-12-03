import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { resetDatabase } from './helpers/db.js';

describe('US-02 Auth & Owner-Only Permissions', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('AC1: registers a user with salted scrypt hash (never plaintext) and returns session token', async () => {
    const email = 'student-a@fpt.edu.vn';
    const plainPassword = 'secretPassword99';

    const res = await request(app).post('/api/auth/register').send({
      name: 'Student A',
      email,
      password: plainPassword,
    });

    expect(res.status).toBe(201);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.token).toContain('.');
    expect(res.body.user.email).toBe(email);
    expect(res.body.user).not.toHaveProperty('passwordHash');

    const dbUser = await prisma.user.findUnique({
      where: { id: res.body.user.id as number },
    });
    expect(dbUser).not.toBeNull();
    expect(dbUser!.passwordHash).not.toBe(plainPassword);
    expect(dbUser!.passwordHash).toContain(':');
    expect(dbUser!.passwordHash).not.toContain(plainPassword);

    const loginOk = await request(app)
      .post('/api/auth/login')
      .send({ email, password: plainPassword });
    expect(loginOk.status).toBe(200);

    const loginFail = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'wrongPassword123' });
    expect(loginFail.status).toBe(401);
    expect(loginFail.body).toEqual({ error: 'Invalid email or password' });
  });

  it('rejects passwords shorter than 8 characters with HTTP 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Short Pass',
      email: 'short@fpt.edu.vn',
      password: '1234567',
    });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: 'Password must be at least 8 characters',
    });
  });

  it('rejects duplicate email registration with HTTP 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Student One',
      email: 'dup@fpt.edu.vn',
      password: 'password123',
    });

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Student Two',
      email: 'dup@fpt.edu.vn',
      password: 'password456',
    });

    expect(dup.status).toBe(409);
    expect(dup.body).toEqual({ error: 'Email is already registered' });
  });

  it('AC2: blocks Student B from PUT/DELETE on Student A request with HTTP 403 Forbidden and keeps record unchanged', async () => {
    const regA = await request(app).post('/api/auth/register').send({
      name: 'Student A',
      email: 'owner-a@fpt.edu.vn',
      password: 'password123',
    });
    const regB = await request(app).post('/api/auth/register').send({
      name: 'Student B',
      email: 'other-b@fpt.edu.vn',
      password: 'password123',
    });
    const regStaff = await request(app).post('/api/auth/register').send({
      name: 'Dorm Staff',
      email: 'staff@fpt.edu.vn',
      password: 'password123',
      staffInviteCode: 'test-staff-invite-code',
    });

    const createRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${regA.body.token as string}`)
      .send({
        title: 'Broken dorm locker',
        description: 'Locker hinge snapped off.',
        room: 'B-102',
        category: 'furniture',
        priority: 'medium',
        reporter: 'Student A',
      });
    expect(createRes.status).toBe(201);
    const createdId = createRes.body.id as number;

    const putByB = await request(app)
      .put(`/api/requests/${createdId}`)
      .set('Authorization', `Bearer ${regB.body.token as string}`)
      .send({ title: 'Hijacked title' });
    expect(putByB.status).toBe(403);
    expect(putByB.body).toEqual({ error: 'Forbidden' });

    const delByB = await request(app)
      .delete(`/api/requests/${createdId}`)
      .set('Authorization', `Bearer ${regB.body.token as string}`);
    expect(delByB.status).toBe(403);
    expect(delByB.body).toEqual({ error: 'Forbidden' });

    const verifyRes = await request(app).get(`/api/requests/${createdId}`);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.title).toBe('Broken dorm locker');

    const putByStaff = await request(app)
      .put(`/api/requests/${createdId}`)
      .set('Authorization', `Bearer ${regStaff.body.token as string}`)
      .send({ status: 'in_progress' });
    expect(putByStaff.status).toBe(200);
    expect(putByStaff.body.status).toBe('in_progress');
  });
});
