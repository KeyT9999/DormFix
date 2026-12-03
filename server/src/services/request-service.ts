import { Prisma, type Request as MaintenanceRequest } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import type {
  CreateRequestInput,
  RequestQueryFilters,
  UpdateRequestInput,
} from '../schemas/request-schema.js';

function isRecordNotFoundError(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025'
  );
}

export async function listRequests(
  filters: RequestQueryFilters = {},
): Promise<MaintenanceRequest[]> {
  const items = await prisma.request.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.category ? { category: filters.category } : {}),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });

  const keyword = filters.q?.trim().toLowerCase();
  if (!keyword) {
    return items;
  }

  return items.filter(
    (item) =>
      item.room.toLowerCase().includes(keyword) ||
      item.title.toLowerCase().includes(keyword) ||
      item.description.toLowerCase().includes(keyword),
  );
}

export interface RequestSummary {
  open: number;
  inProgress: number;
  resolved: number;
  urgent: number;
  total: number;
}

export async function getRequestSummary(): Promise<RequestSummary> {
  const grouped = await prisma.request.groupBy({
    by: ['status', 'priority'],
    _count: { _all: true },
  });

  let open = 0;
  let inProgress = 0;
  let resolved = 0;
  let urgent = 0;

  for (const row of grouped) {
    const count = row._count._all;
    if (row.status === 'open') open += count;
    else if (row.status === 'in_progress') inProgress += count;
    else if (row.status === 'resolved') resolved += count;

    if (row.priority === 'urgent' && row.status !== 'resolved') {
      urgent += count;
    }
  }

  return {
    open,
    inProgress,
    resolved,
    urgent,
    total: open + inProgress + resolved,
  };
}

export async function getRequestById(
  id: number,
): Promise<MaintenanceRequest | null> {
  return prisma.request.findUnique({ where: { id } });
}

export async function createRequest(
  input: CreateRequestInput,
  ownerId: number,
): Promise<MaintenanceRequest> {
  return prisma.request.create({
    data: {
      title: input.title,
      description: input.description,
      room: input.room,
      category: input.category,
      priority: input.priority,
      reporter: input.reporter,
      ownerId,
      status: 'open',
    },
  });
}

export async function updateRequest(
  id: number,
  input: UpdateRequestInput,
): Promise<MaintenanceRequest | null> {
  try {
    return await prisma.request.update({
      where: { id },
      data: input,
    });
  } catch (err) {
    if (isRecordNotFoundError(err)) {
      return null;
    }
    throw err;
  }
}

export async function deleteRequest(id: number): Promise<boolean> {
  try {
    await prisma.request.delete({ where: { id } });
    return true;
  } catch (err) {
    if (isRecordNotFoundError(err)) {
      return false;
    }
    throw err;
  }
}
