import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { resetDatabase } from './helpers/db.js';

describe('US-04 Dorm Staff status updates & resolution notes (Comments)', () => {
  let studentToken = '';
  let staffToken = '';
  let requestId = 0;

  beforeEach(async () => {
    await resetDatabase();

    const studentReg = await request(app).post('/api/auth/register').send({
      name: 'Lan Student',
      email: 'lan-student@fpt.edu.vn',
      password: 'password123',
      role: 'student',
    });
    expect(studentReg.status).toBe(201);
    studentToken = studentReg.body.token as string;

    const staffReg = await request(app).post('/api/auth/register').send({
      name: 'Minh Staff',
      email: 'minh-staff@fpt.edu.vn',
      password: 'password123',
      staffInviteCode: 'test-staff-invite-code',
    });
    expect(staffReg.status).toBe(201);
    staffToken = staffReg.body.token as string;

    const createdReq = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Air conditioner dripping water',
        description: 'Water leaks steadily onto study table.',
        room: 'A-304',
        category: 'plumbing',
        priority: 'high',
        reporter: 'Lan Student',
      });
    expect(createdReq.status).toBe(201);
    requestId = createdReq.body.id as number;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('AC1: allows Dorm Staff to post notes in chronological order and update request status', async () => {
    const first = await request(app)
      .post(`/api/requests/${requestId}/comments`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        body: 'Technician scheduled at 14:00',
        status: 'in_progress',
      });

    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({
      id: expect.any(Number),
      requestId,
      body: 'Technician scheduled at 14:00',
      authorName: 'Minh Staff',
      authorRole: 'staff',
    });

    const afterFirst = await request(app).get(`/api/requests/${requestId}`);
    expect(afterFirst.status).toBe(200);
    expect(afterFirst.body.status).toBe('in_progress');

    const second = await request(app)
      .post(`/api/requests/${requestId}/comments`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        body: 'Drain pipe cleaned and unit tested',
        status: 'resolved',
      });
    expect(second.status).toBe(201);

    const list = await request(app).get(`/api/requests/${requestId}/comments`);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(2);
    expect(list.body[0].body).toBe('Technician scheduled at 14:00');
    expect(list.body[1].body).toBe('Drain pipe cleaned and unit tested');

    const afterSecond = await request(app).get(`/api/requests/${requestId}`);
    expect(afterSecond.status).toBe(200);
    expect(afterSecond.body.status).toBe('resolved');
  });

  it('AC2: rejects empty or whitespace-only comment with HTTP 400 and saves nothing', async () => {
    const res = await request(app)
      .post(`/api/requests/${requestId}/comments`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        body: '   ',
        status: 'in_progress',
      });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Comment cannot be empty' });

    const list = await request(app).get(`/api/requests/${requestId}/comments`);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(0);

    const reqCheck = await request(app).get(`/api/requests/${requestId}`);
    expect(reqCheck.body.status).toBe('open');
  });

  it('rejects unauthenticated requests with 401 and non-staff students with 403', async () => {
    const unauth = await request(app)
      .post(`/api/requests/${requestId}/comments`)
      .send({ body: 'Hello' });
    expect(unauth.status).toBe(401);
    expect(unauth.body).toEqual({ error: 'Authentication required' });

    const studentAttempt = await request(app)
      .post(`/api/requests/${requestId}/comments`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ body: 'Marking resolved myself', status: 'resolved' });
    expect(studentAttempt.status).toBe(403);
    expect(studentAttempt.body).toEqual({
      error: 'Only Dorm Staff can post resolution notes',
    });
  });

  it('returns 404 for non-existent request and 400 for invalid request ID', async () => {
    const missing = await request(app)
      .post('/api/requests/999999/comments')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ body: 'Technician on the way' });
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({ error: 'Request not found' });

    const badId = await request(app)
      .post('/api/requests/abc/comments')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ body: 'Technician on the way' });
    expect(badId.status).toBe(400);
    expect(badId.body).toEqual({ error: 'Invalid request ID' });
  });
});
