import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import { mapAssignmentForClient } from '@/utils/studentData';
import AssignmentsListClient from './AssignmentsListClient';

export const dynamic = 'force-dynamic';

export default async function TeacherAssignmentsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  const classesRes = await apiFetch(`/classes?teacherId=${user.id}`, { token });
  const classes: any[] =
    classesRes.success && Array.isArray(classesRes.data) ? classesRes.data : [];

  const assignmentResponses = await Promise.all(
    classes.map((c: any) => apiFetch(`/assignments/class/${c.id}`, { token }))
  );

  const assignments: any[] = [];
  classes.forEach((c: any, idx: number) => {
    const list =
      assignmentResponses[idx]?.success && Array.isArray(assignmentResponses[idx].data)
        ? assignmentResponses[idx].data
        : [];
    list.forEach((a: any) => {
      assignments.push({
        ...mapAssignmentForClient(a),
        is_daily: true,
        classes: { name: c.name },
      });
    });
  });

  return (
    <AssignmentsListClient
      initialAssignments={assignments}
      classes={classes.map((c: any) => ({
        id: c.id,
        name: c.name,
        is_active: c.isActive !== false,
      }))}
      books={[]}
    />
  );
}
