import { prisma } from '../../src/lib/prisma.js';

export async function resetDatabase(): Promise<void> {
  await prisma.comment.deleteMany();
  await prisma.request.deleteMany();
  await prisma.user.deleteMany();
}
