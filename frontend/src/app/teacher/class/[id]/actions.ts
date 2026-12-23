'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { apiFetch } from '@/utils/api';

export async function updateClassSchedule(
  classId: string,
  _scheduleDays: string[],
  _scheduleTime: string | null
) {
  revalidatePath(`/teacher/class/${classId}`);
  return { success: true };
}

export async function removeStudent(classId: string, _studentId: string) {
  revalidatePath(`/teacher/class/${classId}`);
  return { success: true };
}

export async function restoreStudent(classId: string, _studentId: string) {
  revalidatePath(`/teacher/class/${classId}`);
  return { success: true };
}

export async function createAssignment(formData: FormData) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Not authorized');

  const classId = formData.get('classId') as string;
  const title = formData.get('title') as string;
  const category = ((formData.get('category') as string) || 'General').trim();
  const trackingType = (formData.get('trackingType') as string) || 'checkbox';
  const target = parseInt(formData.get('target') as string) || 1;
  const unit = (formData.get('unit') as string) || 'Times';
  const linkedBookId = (formData.get('linkedBookId') as string) || undefined;
  const externalUrl = (formData.get('externalUrl') as string) || undefined;
  let daysOfWeek: string[] | undefined;
  try {
    const rawDays = formData.get('daysOfWeek') as string;
    if (rawDays) {
      const parsed = JSON.parse(rawDays);
      if (Array.isArray(parsed) && parsed.length > 0) daysOfWeek = parsed;
    }
  } catch {}

  const catLower = category.toLowerCase();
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
      (catLower.includes('prayer') ||
        catLower.includes('salah') ||
        catLower.includes('namaz') ||
        titleLower.includes('five time') ||
        titleLower.includes('5 time') ||
        titleLower.includes('jamaat')));

  const normalizedTrackingType = trackingType === 'prayer_5' ? 'checkbox' : trackingType;

  const type = isFiveTimePrayer
    ? 'prayer'
    : normalizedTrackingType === 'counter' && !linkedBookId
      ? 'zikr'
      : 'standard';

  const res = await apiFetch('/assignments', {
    method: 'POST',
    token,
    body: JSON.stringify({
      title,
      type,
      classId,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      totalPoints: 100,
      trackerConfig: {
        category,
        trackingType: normalizedTrackingType,
        ...(trackingType === 'prayer_5' ? { uiType: 'prayer_5' } : {}),
        targetCount: target,
        target,
        unit,
        linkedBookId,
        externalUrl,
        ...(daysOfWeek ? { daysOfWeek } : {}),
      },
    }),
  });

  if (!res.success) {
    throw new Error(res.message || 'Failed to create assignment');
  }

  revalidatePath(`/teacher/class/${classId}`);
  revalidatePath('/teacher/assignments');
  revalidatePath('/student/class-dashboard');
  return { success: true };
}

export async function uploadClassBook(_formData: FormData) {
  return {
    success: false,
    error: 'Class book uploads are not yet enabled in Express.',
  };
}

export async function deleteClassBook(bookId: string, classId: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return { success: false, error: 'Not authorized' };

  const res = await apiFetch(`/library/${bookId}`, {
    method: 'DELETE',
    token,
  });

  revalidatePath(`/teacher/class/${classId}`);
  return { success: Boolean(res.success), error: res.message };
}

export async function toggleClassActiveStatus(classId: string, _isActive: boolean) {
  revalidatePath(`/teacher/class/${classId}`);
  return { success: true };
}

export async function deleteAssignment(_assignmentId: string, classId?: string) {
  if (classId) revalidatePath(`/teacher/class/${classId}`);
  revalidatePath('/teacher/assignments');
  return { success: true };
}

export async function getStudentActivityReport(
  classId: string,
  studentId: string,
  _daysCount: number = 7
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return { success: false, assignments: [], progress: [] };

  const res = await apiFetch(
    `/assignments/student/${studentId}?scope=class&classId=${classId}`,
    { token }
  );

  const assignments: any[] =
    res.success && Array.isArray(res.data) ? res.data : [];

  return {
    success: true,
    assignments,
    progress: assignments
      .filter((a) => a.submissions && a.submissions.length > 0)
      .map((a) => ({
        assignment_id: a.id,
        ...a.submissions[0].trackerData,
      })),
  };
}

export async function saveClassAttendance(
  classId: string,
  date: string,
  records: { studentId: string; status: string; remarks?: string }[]
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Not authorized');

  const res = await apiFetch('/attendance', {
    method: 'POST',
    token,
    body: JSON.stringify({
      classId,
      date,
      records,
    }),
  });

  if (!res.success) {
    throw new Error(res.message || 'Failed to save attendance');
  }

  revalidatePath(`/teacher/class/${classId}`);
  return { success: true };
}

export async function getClassAttendanceForDate(
  classId: string,
  attendanceDate: string
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return [];

  const res = await apiFetch(
    `/attendance/class/${classId}?date=${attendanceDate}`,
    { token }
  );
  return res.success && Array.isArray(res.data) ? res.data : [];
}

export async function getClassAttendanceHistory(
  classId: string,
  _daysCount: number = 30
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return [];

  const res = await apiFetch(`/attendance/class/${classId}`, { token });
  return res.success && Array.isArray(res.data) ? res.data : [];
}

export async function updateLiveClassroomAction(
  classId: string,
  meetingPlatform: 'jitsi' | 'zoom' | 'meet',
  meetingUrl: string,
  isLiveNow: boolean
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Not authorized');

  const res = await apiFetch(`/classes/${classId}/live`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ meetingPlatform, meetingUrl, isLiveNow }),
  });

  if (!res.success) {
    throw new Error(res.message || 'Failed to update live classroom');
  }

  revalidatePath(`/teacher/class/${classId}`);
  revalidatePath(`/student/class/${classId}`);
  return res.data;
}

export async function getClassAssignmentPerformanceAction(
  classId: string,
  period: 'current_week' | 'last_week' | 'month' = 'current_week',
  month?: string
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) throw new Error('Not authorized');

  const qs = new URLSearchParams({
    period,
    ...(month ? { month } : {}),
  }).toString();

  const res = await apiFetch<any>(`/reports/class/${classId}/performance?${qs}`, {
    token,
  });

  if (!res.success) {
    throw new Error(res.message || 'Failed to load assignment performance');
  }

  return res.data;
}
