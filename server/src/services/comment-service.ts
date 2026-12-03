import { prisma } from '../lib/prisma.js';
import type { CreateCommentInput } from '../schemas/comment-schema.js';

export interface CommentView {
  id: number;
  requestId: number;
  body: string;
  authorId: number;
  authorName: string;
  authorRole: string;
  createdAt: Date;
}

function toCommentView(record: {
  id: number;
  requestId: number;
  body: string;
  authorId: number;
  createdAt: Date;
  author: { name: string; role: string };
}): CommentView {
  return {
    id: record.id,
    requestId: record.requestId,
    body: record.body,
    authorId: record.authorId,
    authorName: record.author.name,
    authorRole: record.author.role,
    createdAt: record.createdAt,
  };
}

export async function listCommentsByRequestId(
  requestId: number,
): Promise<CommentView[] | null> {
  const existing = await prisma.request.findUnique({
    where: { id: requestId },
    select: { id: true },
  });
  if (!existing) return null;

  const comments = await prisma.comment.findMany({
    where: { requestId },
    include: { author: { select: { name: true, role: true } } },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });

  return comments.map(toCommentView);
}

export async function addStaffComment(
  requestId: number,
  authorId: number,
  input: CreateCommentInput,
): Promise<CommentView | null> {
  const existing = await prisma.request.findUnique({
    where: { id: requestId },
    select: { id: true },
  });
  if (!existing) return null;

  const created = await prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({
      data: {
        body: input.body,
        requestId,
        authorId,
      },
      include: { author: { select: { name: true, role: true } } },
    });

    if (input.status) {
      await tx.request.update({
        where: { id: requestId },
        data: { status: input.status },
      });
    }

    return comment;
  });

  return toCommentView(created);
}
