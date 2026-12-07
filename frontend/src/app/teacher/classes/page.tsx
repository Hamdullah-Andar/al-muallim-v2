import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import ClassesListClient from './ClassesListClient';

export const dynamic = 'force-dynamic';

export default async function TeacherClassesPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  const classesRes = await apiFetch(`/classes?teacherId=${user.id}`, { token });
  const classes: any[] =
    classesRes.success && Array.isArray(classesRes.data) ? classesRes.data : [];

  const assignmentLists = await Promise.all(
    classes.map((c: any) => apiFetch(`/assignments/class/${c.id}`, { token }))
  );

  const mappedClasses = classes.map((c: any, idx: number) => {
    const classAssignments =
      assignmentLists[idx]?.success && Array.isArray(assignmentLists[idx].data)
        ? assignmentLists[idx].data
        : [];

    return {
      id: c.id,
      name: c.name,
      description: c.description || '',
      classCode: c.classCode,
      isActive: c.isActive !== false,
      studentCount: Array.isArray(c.enrollments) ? c.enrollments.length : 0,
      dailyAssignmentsCount: classAssignments.length,
      createdAt: c.createdAt,
      schedule_days: c.scheduleDays || [],
      schedule_time: c.scheduleTime || null,
    };
  });

  return (
    <ClassesListClient
      classes={mappedClasses}
      teacherName={user.name || 'Teacher'}
    />
  );
}
