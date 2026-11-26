'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { apiFetch } from '@/utils/api';

export async function joinClass(formData: FormData) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  if (!token) {
    return { error: 'Not authorized. Please sign in again.' };
  }

  const classCode = (formData.get('classCode') as string)?.trim().toUpperCase();

  if (!classCode || classCode.length !== 6) {
    return { error: 'Invalid class code format. It must be exactly 6 characters.' };
  }

  const res = await apiFetch<{
    name?: string;
    teacher?: string;
  }>('/enrollments/join', {
    method: 'POST',
    token,
    body: JSON.stringify({ classCode }),
  });

  if (!res.success) {
    if ((res as any).errorCode === 'CLASS_CLOSED') {
      return {
        error: 'CLASS_CLOSED',
        className: res.data?.name || 'This Class',
        teacher: res.data?.teacher || 'the instructor',
      };
    }

    return {
      error: res.message || 'Class not found. Please verify the code with your teacher.',
    };
  }

  revalidatePath('/student', 'layout');
  revalidatePath('/student/class-dashboard');
  revalidatePath('/student/classes');

  return {
    success: true,
    classData: {
      name: res.data?.name || 'Your New Class',
      teacher: res.data?.teacher || 'your instructor',
    },
  };
}