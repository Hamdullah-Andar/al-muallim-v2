import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import {
  mapAssignmentsWithTodayProgress,
  getAssignmentFraction,
} from '@/utils/studentData';
import ClassDetailClient from '@/components/student/ClassDetailClient';

export const dynamic = 'force-dynamic';

export default async function ClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  const [enrollRes, assignmentsRes] = await Promise.all([
    apiFetch(`/enrollments/student/${user.id}`, { token }),
    apiFetch(`/assignments/student/${user.id}?scope=class&classId=${id}`, { token }),
  ]);

  const enrollments: any[] =
    enrollRes.success && Array.isArray(enrollRes.data) ? enrollRes.data : [];
  const enrollment = enrollments.find((e: any) => e.classId === id || e.class?.id === id);

  if (!enrollment?.class) {
    redirect('/student/classes');
  }

  const classData = {
    ...enrollment.class,
    teacher: enrollment.class.teacher
      ? { full_name: enrollment.class.teacher.name }
      : { full_name: 'Class Instructor' },
  };

  const rawAssignments: any[] =
    assignmentsRes.success && Array.isArray(assignmentsRes.data)
      ? assignmentsRes.data
      : [];

  const { assignments, initialProgress } =
    mapAssignmentsWithTodayProgress(rawAssignments);

  const totalProgress = rawAssignments.reduce(
    (sum: number, a: any) => sum + getAssignmentFraction(a, a.submissions?.[0]?.trackerData),
    0
  );
  const progressPercentage =
    assignments.length > 0 ? Math.round((totalProgress / assignments.length) * 100) : 0;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0a0a0a] pb-24">
      <ClassDetailClient
        classData={classData}
        initialAssignments={assignments}
        initialProgress={initialProgress}
        progressPercentage={progressPercentage}
        studentId={user.id}
      />
    </div>
  );
}
