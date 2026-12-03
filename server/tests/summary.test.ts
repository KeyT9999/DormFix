import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { resetDatabase } from './helpers/db.js';

describe('GET /api/requests/summary (MVP Feedback #9)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns all zeros on an empty database', async () => {
    const res = await request(app).get('/api/requests/summary');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      open: 0,
      inProgress: 0,
      resolved: 0,
      urgent: 0,
      total: 0,
    });
  });

  it('returns accurate global status counts and counts urgent across both open and in_progress', async () => {
    await prisma.request.createMany({
      data: [
        {
          title: 'Leak 1',
          description: 'Water',
          room: 'A-304',
          category: 'plumbing',
          priority: 'urgent',
          status: 'open',
          reporter: 'Lan',
        },
        {
          title: 'Sparking outlet',
          description: 'Urgent electrical',
          room: 'B-102',
          category: 'electrical',
          priority: 'urgent',
          status: 'in_progress',
          reporter: 'Minh',
        },
        {
          title: 'Resolved urgent',
          description: 'Already fixed',
          room: 'C-201',
          category: 'electrical',
          priority: 'urgent',
          status: 'resolved',
          reporter: 'Hoa',
        },
      ],
    });

    const res = await request(app).get('/api/requests/summary');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      open: 1,
      inProgress: 1,
      resolved: 1,
      urgent: 2,
      total: 3,
    });
  });
});
