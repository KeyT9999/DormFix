export type UserRole = 'student' | 'staff';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  staffInviteCode?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}
