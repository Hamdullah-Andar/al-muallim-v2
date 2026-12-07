'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { apiFetch } from '@/utils/api';

export async function createNewClass(formData: FormData) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  if (!token) {
    return { error: 'You must be logged in to create a class.' };
  }

  const name = (formData.get('name') as string)?.trim();
  const description = (formData.get('description') as string)?.trim() || '';
  const scheduleDaysRaw = formData.get('schedule_days') as string;
  const scheduleTime = (formData.get('schedule_time') as string) || null;

  let scheduleDays: string[] = [];
  try {
    const parsed = JSON.parse(scheduleDaysRaw || '[]');
    if (Array.isArray(parsed)) scheduleDays = parsed;
  } catch {
    scheduleDays = [];
  }

  if (!name) {
    return { error: 'Class name is required.' };
  }

  const res = await apiFetch<any>('/classes', {
    method: 'POST',
    token,
    body: JSON.stringify({
      name,
      description,
      scheduleDays,
      scheduleTime,
    }),
  });

  if (!res.success || !res.data) {
    return {
      error: res.message || (res as any).error || 'Failed to create class. Please try again.',
    };
  }

  revalidatePath('/teacher', 'layout');
  revalidatePath('/teacher/dashboard');
  revalidatePath('/teacher/class-dashboard');
  revalidatePath('/teacher/classes');

  return {
    success: true,
    class: {
      ...res.data,
      class_code: res.data.classCode,
    },
  };
}
