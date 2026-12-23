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
        completedValue:
          completedValue !== null && completedValue !== undefined
            ? completedValue
            : isCompleted
              ? 1
              : 0,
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
  const targetRaw = formData.get('target') as string;
  const parsedTarget = parseInt(targetRaw, 10);
  const target = Number.isNaN(parsedTarget) ? 1 : parsedTarget;
  const unit = (formData.get('unit') as string) || '';
  const linkedBookId = (formData.get('linkedBookId') as string) || '';
  const externalUrl = (formData.get('externalUrl') as string) || '';
  let daysOfWeek: string[] | undefined;
  try {
    const rawDays = formData.get('daysOfWeek') as string;
    if (rawDays) {
      const parsed = JSON.parse(rawDays);
      if (Array.isArray(parsed) && parsed.length > 0) daysOfWeek = parsed;
    }
  } catch {}

  const categoryLower = category.toLowerCase();
  const titleLower = (title || '').toLowerCase();
  const isSingleNafl =
    titleLower.includes('tahajjud') ||
    titleLower.includes('duha') ||
    titleLower.includes('ishraq') ||
    titleLower.includes('witr') ||
    titleLower.includes('nafl') ||
    titleLower.includes('nawafil');
  const isFiveTimePrayer =
    trackingType === 'prayer_5' ||
    (!isSingleNafl &&
      trackingType !== 'checkbox' &&
      (categoryLower.includes('prayer') ||
        categoryLower.includes('salah') ||
        categoryLower.includes('namaz') ||
        titleLower.includes('five time') ||
        titleLower.includes('5 time') ||
        titleLower.includes('jamaat')));

  const normalizedTrackingType = trackingType === 'prayer_5' ? 'checkbox' : trackingType;

  const assignmentType = isFiveTimePrayer
    ? 'prayer'
    : normalizedTrackingType === 'counter' && !linkedBookId
      ? 'zikr'
      : 'standard';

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
        trackingType: normalizedTrackingType,
        ...(trackingType === 'prayer_5' ? { uiType: 'prayer_5' } : {}),
        category,
        ...(unit ? { unit } : {}),
        ...(linkedBookId ? { linkedBookId } : {}),
        ...(externalUrl ? { externalUrl } : {}),
        ...(daysOfWeek ? { daysOfWeek } : {}),
      },
    }),
  });

  if (!res.success) {
    throw new Error(res.message || 'Failed to create personal habit');
  }

  revalidatePath('/student/dashboard');
  revalidatePath('/student/habits');
  revalidatePath('/student/assignments');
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