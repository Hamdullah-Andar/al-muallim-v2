'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { apiFetch } from '@/utils/api';

/**
 * Sync Zikr Counter progress with Express Backend
 */
export async function incrementZikrProgress(
  assignmentId: string,
  newCount: number,
  isCompleted: boolean
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  if (!token) throw new Error('Not authorized');

  // Submit to Express backend: POST /api/assignments/:assignmentId/submit
  const res = await apiFetch(`/assignments/${assignmentId}/submit`, {
    method: 'POST',
    token,
    body: JSON.stringify({
      trackerData: {
        currentCount: newCount,
        isCompleted,
        lastLoggedAt: new Date().toISOString(),
      },
    }),
  });

  if (!res.success) {
    console.error('Failed to update zikr progress:', res.message);
  }

  revalidatePath('/student/class-dashboard');
}

/**
 * Toggle standard assignment or habit progress
 */
export async function toggleAssignmentProgress(
  assignmentId: string,
  isCompleted: boolean,
  completedValue: number | null
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  if (!token) throw new Error('Not authorized');

  const res = await apiFetch(`/assignments/${assignmentId}/submit`, {
    method: 'POST',
    token,
    body: JSON.stringify({
      trackerData: {
        isCompleted,
        completedValue: completedValue || (isCompleted ? 1 : 0),
        lastLoggedAt: new Date().toISOString(),
      },
    }),
  });

  if (!res.success) {
    console.error('Failed to update assignment progress:', res.message);
  }

  revalidatePath('/student/class-dashboard');
}

/**
 * Toggle Prayer Habit mask with Express Backend
 */
export async function togglePrayerMask(
  assignmentId: string,
  maskValue: number
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  if (!token) throw new Error('Not authorized');

  const res = await apiFetch(`/assignments/${assignmentId}/submit`, {
    method: 'POST',
    token,
    body: JSON.stringify({
      trackerData: {
        prayerMask: maskValue,
        lastLoggedAt: new Date().toISOString(),
      },
    }),
  });

  if (!res.success) {
    console.error('Failed to update prayer habit:', res.message);
  }

  revalidatePath('/student/dashboard');
  revalidatePath('/student/class-dashboard');
}

/**
 * Create Personal Habit
 */
export async function createPersonalHabit(formData: FormData) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  if (!token) throw new Error('Not authorized');

  const category = (formData.get('category') as string) || '';
  const title = formData.get('title') as string;
  const trackingType = formData.get('trackingType') as string;
  const target = parseInt(formData.get('target') as string) || 1;

  const categoryLower = category.toLowerCase();
  const assignmentType =
    categoryLower === 'prayer' ? 'prayer' : categoryLower === 'zikr' ? 'zikr' : 'standard';

  // Save habit as an assignment via Express API
  const res = await apiFetch('/assignments', {
    method: 'POST',
    token,
    body: JSON.stringify({
      title,
      type: assignmentType,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      totalPoints: 10,
      trackerConfig: {
        target,
        trackingType,
        category,
      },
    }),
  });

  if (!res.success) {
    throw new Error(res.message || 'Failed to create personal habit');
  }

  revalidatePath('/student/dashboard');
}

/**
 * Update Mankirat (Avoidance of Bad Habits) progress
 */
export async function updateMankiratProgress(
  assignmentId: string,
  sensesData: Record<string, boolean>
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  if (!token) throw new Error('Not authorized');

  const res = await apiFetch(`/assignments/${assignmentId}/submit`, {
    method: 'POST',
    token,
    body: JSON.stringify({
      trackerData: {
        senses: sensesData,
        lastLoggedAt: new Date().toISOString(),
      },
    }),
  });

  if (!res.success) {
    console.error('Failed to update Mankirat progress:', res.message);
  }

  revalidatePath('/student/class-dashboard');
}

/**
 * Sync Library reading progress (persistent BookProgress + optional linked assignment)
 */
export async function syncLibraryPortionRead(
  _isQuranBook: boolean,
  bookId: string,
  assignmentId?: string | null,
  bookTitle?: string,
  portionNumber?: number,
  _fileUrl?: string
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Not authorized');

  const res = await apiFetch('/book-progress/sync', {
    method: 'POST',
    token,
    body: JSON.stringify({
      bookId,
      bookTitle: bookTitle || null,
      portionNumber: portionNumber || 1,
      assignmentId: assignmentId || null,
    }),
  });

  if (!res.success) {
    throw new Error(res.message || 'Failed to sync reading progress');
  }

  revalidatePath('/student/dashboard');
  revalidatePath('/student/class-dashboard');
  revalidatePath('/student/library');
  revalidatePath('/student/personal-library');
  revalidatePath(`/student/library/${bookId}`);
  revalidatePath(`/student/personal-library/${bookId}`);
}