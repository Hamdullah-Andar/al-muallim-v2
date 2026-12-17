import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import StudentLayoutClient from '@/components/student/StudentLayoutClient';
import { cookies } from 'next/headers';

export default async function StudentLayout({
  children,
  modal,
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  if (user.role !== 'student') {
    redirect('/teacher/dashboard');
  }

  // Check if student is enrolled in classes via Express API
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  const enrollmentsRes = await apiFetch(`/enrollments/student/${user.id}`, { token });
  const enrollments =
    enrollmentsRes.success && Array.isArray(enrollmentsRes.data)
      ? enrollmentsRes.data
      : [];
  const hasClasses = enrollments.length > 0;
  const liveMeetings: Record<string, { meetingUrl: string | null; isLiveNow: boolean; isActive: boolean }> = {};
  for (const e of enrollments) {
    const c = e.class;
    if (c?.id) {
      liveMeetings[c.id] = {
        meetingUrl: c.meetingUrl || null,
        isLiveNow: Boolean(c.isLiveNow),
        isActive: c.isActive !== false,
      };
    }
  }

  return (
    <StudentLayoutClient
      profileName={user.name || 'Student'}
      userEmail={user.email || ''}
      hasClasses={hasClasses}
      liveMeetings={liveMeetings}
      modal={modal}
    >
      {children}
    </StudentLayoutClient>
  );
}