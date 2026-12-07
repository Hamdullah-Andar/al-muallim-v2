import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import { isSubmissionCompleted } from '@/utils/studentData';
import ClassesClient from './ClassesClient';

export const dynamic = 'force-dynamic';

export default async function JoinedClassesPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  const [enrollRes, assignmentsRes, submissionsRes] = await Promise.all([
    apiFetch(`/enrollments/student/${user.id}`, { token }),
    apiFetch(`/assignments/student/${user.id}?scope=class`, { token }),
    apiFetch(`/assignments/student/${user.id}/submissions`, { token }),
  ]);

  const enrollments: any[] =
    enrollRes.success && Array.isArray(enrollRes.data) ? enrollRes.data : [];
  const rawAssignments: any[] =
    assignmentsRes.success && Array.isArray(assignmentsRes.data)
      ? assignmentsRes.data
      : [];
  const allSubs: any[] =
    submissionsRes.success && Array.isArray(submissionsRes.data)
      ? submissionsRes.data
      : [];

  // Map assignmentId -> classId and count assignments per class
  const assignmentById = new Map<string, any>();
  const assignmentsPerClass: Record<string, number> = {};
  rawAssignments.forEach((a: any) => {
    assignmentById.set(a.id, a);
    if (a.classId) {
      assignmentsPerClass[a.classId] = (assignmentsPerClass[a.classId] || 0) + 1;
    }
  });

  // Compute weekly completion rates (last 7 days vs prior 7 days)
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const classWeekMap: Record<string, { thisWeek: number; lastWeek: number }> = {};

  allSubs.forEach((s: any) => {
    const a = assignmentById.get(s.assignmentId);
    if (!a?.classId) return;
    if (!isSubmissionCompleted(a, s.trackerData)) return;

    const ageDays = (now - new Date(s.submittedAt || s.updatedAt).getTime()) / dayMs;
    if (!classWeekMap[a.classId]) {
      classWeekMap[a.classId] = { thisWeek: 0, lastWeek: 0 };
    }
    if (ageDays <= 7) {
      classWeekMap[a.classId].thisWeek++;
    } else if (ageDays <= 14) {
      classWeekMap[a.classId].lastWeek++;
    }
  });

  const mockCategories = ['Quranic Studies', 'Language', 'History', 'Spirituality'];
  const mockImages = [
    'https://placehold.co/600x400/092B2B/FFF?text=Quranic+Studies',
    'https://placehold.co/600x400/0f4c4c/FFF?text=Language',
    'https://placehold.co/600x400/156969/FFF?text=History',
    'https://placehold.co/600x400/1e8989/FFF?text=Spirituality',
  ];

  const mappedClasses = enrollments
    .filter((e: any) => e.class)
    .map((e: any, index: number) => {
      const c = e.class;
      const totalPossible = (assignmentsPerClass[c.id] || 0) * 7;
      const weekData = classWeekMap[c.id] || { thisWeek: 0, lastWeek: 0 };

      const thisWeekPct =
        totalPossible > 0 ? Math.min(100, Math.round((weekData.thisWeek / totalPossible) * 100)) : 0;
      const lastWeekPct =
        totalPossible > 0 ? Math.min(100, Math.round((weekData.lastWeek / totalPossible) * 100)) : 0;

      const trend: 'up' | 'down' | 'same' =
        thisWeekPct > lastWeekPct ? 'up' : thisWeekPct < lastWeekPct ? 'down' : 'same';

      return {
        id: c.id,
        name: c.name || 'Unknown Class',
        description: c.description || '',
        teacherId: c.classTeacherId || null,
        teacherName: c.teacher?.name || 'Class Instructor',
        category: mockCategories[index % mockCategories.length],
        imageUrl: mockImages[index % mockImages.length],
        progress: thisWeekPct,
        lastWeekProgress: lastWeekPct,
        trend,
        isActive: c.isActive !== false && e.status === 'active',
      };
    });

  return (
    <ClassesClient
      classes={mappedClasses}
      userId={user.id}
      userName={user.name || 'Student'}
    />
  );
}
