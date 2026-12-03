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

  it('returns accurate global status and active-urgent counts', async () => {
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
          title: 'Fan 2',
          description: 'Slow',
          room: 'B-102',
          category: 'electrical',
          priority: 'medium',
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
      urgent: 1,
      total: 3,
    });
  });
});
