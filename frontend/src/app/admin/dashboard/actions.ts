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
  revalidatePath('/student/dashboard');
  revalidatePath('/student/class-dashboard');
  revalidatePath('/student/habits');
  revalidatePath('/student/assignments');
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
  revalidatePath('/student/dashboard');
  revalidatePath('/student/class-dashboard');
  revalidatePath('/student/habits');
  revalidatePath('/student/assignments');
  return { success: true, message: res.message };
}

export async function toggleAssignmentActiveAdmin(assignmentId: string, isActive: boolean) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Unauthorized');

  const res = await apiFetch(`/admin/assignments/${assignmentId}/status`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ isActive }),
  });

  if (!res.success) {
    throw new Error(res.message || 'Failed to update assignment status');
  }

  revalidatePath('/admin/dashboard');
  revalidatePath('/student/dashboard');
  revalidatePath('/student/class-dashboard');
  revalidatePath('/student/habits');
  revalidatePath('/student/assignments');
  return { success: true, message: res.message };
}

export async function deleteAssignmentAdminAction(assignmentId: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Unauthorized');

  const res = await apiFetch(`/admin/assignments/${assignmentId}`, {
    method: 'DELETE',
    token,
  });

  if (!res.success) {
    throw new Error(res.message || 'Failed to delete assignment');
  }

  revalidatePath('/admin/dashboard');
  revalidatePath('/student/dashboard');
  revalidatePath('/student/class-dashboard');
  revalidatePath('/student/habits');
  revalidatePath('/student/assignments');
  return { success: true, message: res.message };
}

export async function toggleClassActiveAdmin(classId: string, isActive: boolean) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Unauthorized');

  const res = await apiFetch(`/admin/classes/${classId}/status`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ isActive }),
  });

  if (!res.success) {
    throw new Error(res.message || 'Failed to update classroom status');
  }

  revalidatePath('/admin/dashboard');
  revalidatePath('/student/dashboard');
  revalidatePath('/student/class-dashboard');
  revalidatePath('/student/habits');
  revalidatePath('/student/assignments');
  return { success: true, message: res.message };
}
