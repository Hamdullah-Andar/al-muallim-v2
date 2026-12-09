'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { apiFetch } from '@/utils/api';

export async function approveTeacher(userId: string, approved: boolean = true) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Unauthorized');

  const res = await apiFetch(`/admin/users/${userId}/approve`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ approved }),
  });

  if (!res.success) {
    throw new Error(res.message || 'Failed to update teacher approval');
  }

  revalidatePath('/admin/dashboard');
  return { success: true, message: res.message };
}

export async function toggleUserStatus(userId: string, isActive: boolean) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Unauthorized');

  const res = await apiFetch(`/admin/users/${userId}/status`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ isActive }),
  });

  if (!res.success) {
    throw new Error(res.message || 'Failed to update user status');
  }

  revalidatePath('/admin/dashboard');
  return { success: true, message: res.message };
}
