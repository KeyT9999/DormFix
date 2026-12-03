import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { resetDatabase } from './helpers/db.js';

describe('Requests CRUD API', () => {
  let authToken = '';
  let ownerId = 0;

  beforeEach(async () => {
    await resetDatabase();
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Lan Nguyen',
      email: 'lan@fpt.edu.vn',
      password: 'password123',
    });
    expect(reg.status).toBe(201);
    authToken = reg.body.token as string;
    ownerId = reg.body.user.id as number;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('rejects unauthenticated POST with HTTP 401', async () => {
    const res = await request(app).post('/api/requests').send({
      title: 'Broken fan',
      description: 'Ceiling fan not spinning',
      room: 'A-304',
      category: 'electrical',
      priority: 'medium',
      reporter: 'Lan',
    });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Authentication required' });
  });

  it('rejects empty title with HTTP 400 and { error }', async () => {
    const res = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        title: '   ',
        description: 'AC leaking water',
        room: 'A-304',
        category: 'plumbing',
        priority: 'high',
        reporter: 'Lan',
      });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Title is required' });
  });

  it('creates, reads, lists, updates, and deletes a Request as owner', async () => {
    const createRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        title: 'Leaking air conditioner',
        description: 'Water dripping onto study desk since last night.',
        room: 'A-304',
        category: 'plumbing',
        priority: 'high',
        reporter: 'Lan Nguyen',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body).toMatchObject({
      id: expect.any(Number),
      title: 'Leaking air conditioner',
      status: 'open',
      room: 'A-304',
      ownerId,
    });

    const createdId = createRes.body.id as number;

    const listRes = await request(app).get('/api/requests');
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(1);

    const getRes = await request(app).get(`/api/requests/${createdId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.id).toBe(createdId);

    const putRes = await request(app)
      .put(`/api/requests/${createdId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ status: 'in_progress', priority: 'urgent' });
    expect(putRes.status).toBe(200);
    expect(putRes.body).toMatchObject({
      status: 'in_progress',
      priority: 'urgent',
    });

    const delRes = await request(app)
      .delete(`/api/requests/${createdId}`)
      .set('Authorization', `Bearer ${authToken}`);
    expect(delRes.status).toBe(204);

    const afterDeleteRes = await request(app).get(`/api/requests/${createdId}`);
    expect(afterDeleteRes.status).toBe(404);
    expect(afterDeleteRes.body).toEqual({ error: 'Request not found' });
  });

  it('returns HTTP 400 for non-numeric ID', async () => {
    const res = await request(app).get('/api/requests/abc');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid request ID' });
  });

  it('rejects empty PUT payload with 400 and missing request ID with 404', async () => {
    const emptyPut = await request(app)
      .put('/api/requests/1')
      .set('Authorization', `Bearer ${authToken}`)
      .send({});
    expect(emptyPut.status).toBe(400);
    expect(emptyPut.body).toEqual({
      error: 'At least one field is required to update a request',
    });

    const missingPut = await request(app)
      .put('/api/requests/999999')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ status: 'resolved' });
    expect(missingPut.status).toBe(404);
    expect(missingPut.body).toEqual({ error: 'Request not found' });
  });
});
