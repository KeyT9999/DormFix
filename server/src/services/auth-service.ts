import { Prisma } from '@prisma/client';
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
} from '../lib/auth-crypto.js';
import { prisma } from '../lib/prisma.js';
import type {
  LoginInput,
  RegisterInput,
  UserRole,
} from '../schemas/auth-schema.js';

export interface SafeUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  createdAt: Date;
}

export interface AuthResult {
  token: string;
  user: SafeUser;
}

export class AuthServiceError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'AuthServiceError';
    this.statusCode = statusCode;
  }
}

function toSafeUser(user: {
  id: number;
  email: string;
  name: string;
  role: string;
  createdAt: Date;
}): SafeUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role === 'staff' ? 'staff' : 'student',
    createdAt: user.createdAt,
  };
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const passwordHash = hashPassword(input.password);

  try {
    const created = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        role: input.role,
      },
    });

    const user = toSafeUser(created);
    const token = signSessionToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return { token, user };
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002'
    ) {
      throw new AuthServiceError('Email is already registered', 409);
    }
    throw err;
  }
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!existing || !verifyPassword(input.password, existing.passwordHash)) {
    throw new AuthServiceError('Invalid email or password', 401);
  }

  const user = toSafeUser(existing);
  const token = signSessionToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  return { token, user };
}

export async function getSafeUserById(id: number): Promise<SafeUser | null> {
  const user = await prisma.user.findUnique({ where: { id } });
  return user ? toSafeUser(user) : null;
}
