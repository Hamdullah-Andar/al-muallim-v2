import { notFound, redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import { mapAssignmentForClient } from '@/utils/studentData';
import ClassDetailClient from './ClassDetailClient';

export const dynamic = 'force-dynamic';

export default async function ClassDetail({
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

  const [classRes, enrollRes, assignRes, quizzesRes] = await Promise.all([
    apiFetch(`/classes/${id}`, { token }),
    apiFetch(`/enrollments/class/${id}`, { token }),
    apiFetch(`/assignments/class/${id}`, { token }),
    apiFetch(`/quizzes/class/${id}`, { token }),
  ]);

  const rawClass: any = classRes.success ? classRes.data : null;
  if (!rawClass) {
    notFound();
  }

  if (
    user.role !== 'admin' &&
    rawClass.classTeacherId &&
    rawClass.classTeacherId !== user.id
  ) {
    notFound();
  }

  const classData = {
    ...rawClass,
    class_code: rawClass.classCode,
    is_active: rawClass.isActive !== false,
    teacher_id: rawClass.classTeacherId,
    schedule_days: rawClass.scheduleDays || [],
    schedule_time: rawClass.scheduleTime || null,
  };

  const rawEnrollments: any[] =
    enrollRes.success && Array.isArray(enrollRes.data) ? enrollRes.data : [];
  const students = rawEnrollments.map((e: any) => ({
    id: e.id,
    student_id: e.studentId,
    is_active: e.status === 'active',
    profiles: { full_name: e.student?.name || 'Student' },
  }));

  const rawAssignments: any[] =
    assignRes.success && Array.isArray(assignRes.data) ? assignRes.data : [];
  const assignments = rawAssignments.map((a: any) => ({
    ...mapAssignmentForClient(a),
    is_daily: true,
  }));

  const quizzes: any[] =
    quizzesRes.success && Array.isArray(quizzesRes.data) ? quizzesRes.data : [];

  return (
    <ClassDetailClient
      classData={classData}
      students={students}
      assignments={assignments}
      books={[]}
      quizzes={quizzes}
    />
  );
}
