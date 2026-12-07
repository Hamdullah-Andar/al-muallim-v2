'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { apiFetch } from '@/utils/api';

const PRAYER_BITS: Record<string, number> = {
  Fajr: 1,
  Dhuhr: 2,
  Asr: 4,
  Maghrib: 8,
  Isha: 16,
};

async function submitAndRevalidate(
  assignmentId: string,
  trackerData: Record<string, any>,
  classId: string
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Not authorized');

  const res = await apiFetch(`/assignments/${assignmentId}/submit`, {
    method: 'POST',
    token,
    body: JSON.stringify({ trackerData }),
  });

  if (!res.success) {
    throw new Error(res.message || 'Failed to submit progress');
  }

  revalidatePath(`/student/class/${classId}`);
  revalidatePath('/student/class-dashboard');
  revalidatePath('/student/dashboard');
  revalidatePath('/student/assignments');
}

export async function logZikrSession(
  studentId: string,
  assignmentId: string,
  count: number,
  _date: string,
  classId: string
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Not authorized');

  const assignmentsRes = await apiFetch(
    `/assignments/student/${studentId}?scope=class&classId=${classId}`,
    { token }
  );
  const currentAssignment = (assignmentsRes.data || []).find(
    (a: any) => a.id === assignmentId
  );
  const prevCount = currentAssignment?.submissions?.[0]?.trackerData?.currentCount || 0;
  const target =
    currentAssignment?.trackerConfig?.targetCount ||
    currentAssignment?.trackerConfig?.target ||
    100;
  const newCount = Math.min(prevCount + count, target);

  await submitAndRevalidate(
    assignmentId,
    {
      currentCount: newCount,
      isCompleted: newCount >= target,
      lastLoggedAt: new Date().toISOString(),
    },
    classId
  );

  return { success: true };
}

export async function togglePrayer(
  studentId: string,
  assignmentId: string,
  prayerName: string,
  checked: boolean,
  _date: string,
  classId: string
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Not authorized');

  const assignmentsRes = await apiFetch(
    `/assignments/student/${studentId}?scope=class&classId=${classId}`,
    { token }
  );
  const currentAssignment = (assignmentsRes.data || []).find(
    (a: any) => a.id === assignmentId
  );
  const prevMask = currentAssignment?.submissions?.[0]?.trackerData?.prayerMask || 0;
  const bit = PRAYER_BITS[prayerName] || 0;
  const nextMask = checked ? prevMask | bit : prevMask & ~bit;

  await submitAndRevalidate(
    assignmentId,
    {
      prayerMask: nextMask,
      lastLoggedAt: new Date().toISOString(),
    },
    classId
  );

  return { success: true };
}

export async function logExtraReadingSession(
  studentId: string,
  assignmentId: string,
  count: number,
  _date: string,
  classId: string
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Not authorized');

  const assignmentsRes = await apiFetch(
    `/assignments/student/${studentId}?scope=class&classId=${classId}`,
    { token }
  );
  const currentAssignment = (assignmentsRes.data || []).find(
    (a: any) => a.id === assignmentId
  );
  const prevValue = currentAssignment?.submissions?.[0]?.trackerData?.completedValue || 0;
  const newValue = prevValue + count;

  await submitAndRevalidate(
    assignmentId,
    {
      completedValue: newValue,
      isCompleted: true,
      lastLoggedAt: new Date().toISOString(),
    },
    classId
  );

  return { success: true };
}
