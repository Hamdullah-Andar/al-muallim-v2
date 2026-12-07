import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import {
  getStudentClassMap,
  mapAssignmentsWithTodayProgress,
} from '@/utils/studentData';
import AssignmentsClient from './AssignmentsClient';

export const dynamic = 'force-dynamic';

export default async function StudentAssignmentsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  const [{ classMap }, assignmentsRes] = await Promise.all([
    getStudentClassMap(user.id, token),
    apiFetch(`/assignments/student/${user.id}?scope=class`, { token }),
  ]);

  const rawAssignments: any[] =
    assignmentsRes.success && Array.isArray(assignmentsRes.data)
      ? assignmentsRes.data
      : [];

  const { assignments, initialProgress } =
    mapAssignmentsWithTodayProgress(rawAssignments);

  const todayDateStr = new Date().toISOString().split('T')[0];

  return (
    <AssignmentsClient
      user={user}
      profile={{ id: user.id, full_name: user.name, email: user.email }}
      assignments={assignments}
      classMap={classMap}
      initialProgress={initialProgress}
      todayDateStr={todayDateStr}
    />
  );
}
