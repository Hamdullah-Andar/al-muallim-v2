import { cookies } from 'next/headers';
import { apiFetch } from './api';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'teacher' | 'student' | 'parent';
  avatar?: string | null;
}

/**
 * Gets current logged-in user from Express backend /api/auth/me
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  if (!token) {
    return null;
  }

  const res = await apiFetch<AuthUser>('/auth/me', { token });
  
  if (res.user) {
    return res.user;
  }

  if (res.success && res.data) {
    return res.data;
  }

  return null;
}