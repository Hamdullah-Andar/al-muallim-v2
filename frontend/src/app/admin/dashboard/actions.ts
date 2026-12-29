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

export async function createTaskCategoryAdmin(payload: {
  name: string;
  allowCustomTitle: boolean;
  scope: 'both' | 'class' | 'personal';
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Unauthorized');

  const res = await apiFetch('/task-catalog/categories', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
  if (!res.success) throw new Error(res.message || 'Failed to create category');
  revalidatePath('/admin/dashboard');
  return res;
}

export async function updateTaskCategoryAdmin(
  id: string,
  payload: { name?: string; allowCustomTitle?: boolean; scope?: string; isActive?: boolean }
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Unauthorized');

  const res = await apiFetch(`/task-catalog/categories/${id}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
  if (!res.success) throw new Error(res.message || 'Failed to update category');
  revalidatePath('/admin/dashboard');
  return res;
}

export async function deleteTaskCategoryAdmin(id: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Unauthorized');

  const res = await apiFetch(`/task-catalog/categories/${id}`, {
    method: 'DELETE',
    token,
  });
  if (!res.success) throw new Error(res.message || 'Failed to delete category');
  revalidatePath('/admin/dashboard');
  return res;
}

export async function createTaskTemplateAdmin(payload: {
  categoryId: string;
  title: string;
  trackingType: 'checkbox' | 'counter' | 'percentage' | 'prayer_5' | 'reading';
  defaultTarget: number;
  unit?: string | null;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Unauthorized');

  const res = await apiFetch('/task-catalog/templates', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
  if (!res.success) throw new Error(res.message || 'Failed to add task title');
  revalidatePath('/admin/dashboard');
  return res;
}

export async function updateTaskTemplateAdmin(
  id: string,
  payload: { title?: string; trackingType?: string; defaultTarget?: number; unit?: string | null }
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Unauthorized');

  const res = await apiFetch(`/task-catalog/templates/${id}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
  if (!res.success) throw new Error(res.message || 'Failed to update task title');
  revalidatePath('/admin/dashboard');
  return res;
}

export async function deleteTaskTemplateAdmin(id: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Unauthorized');

  const res = await apiFetch(`/task-catalog/templates/${id}`, {
    method: 'DELETE',
    token,
  });
  if (!res.success) throw new Error(res.message || 'Failed to delete task title');
  revalidatePath('/admin/dashboard');
  return res;
}

export async function updateSupportMessageStatusAdmin(
  id: string,
  status: 'open' | 'resolved'
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Unauthorized');

  const res = await apiFetch(`/support/${id}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ status }),
  });
  if (!res.success) throw new Error(res.message || 'Failed to update support message');
  revalidatePath('/admin/dashboard');
  return res;
}
