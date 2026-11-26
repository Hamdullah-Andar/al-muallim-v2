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
  const hasClasses = Boolean(
    enrollmentsRes.success &&
      Array.isArray(enrollmentsRes.data) &&
      enrollmentsRes.data.length > 0
  );

  return (
    <StudentLayoutClient
      profileName={user.name || 'Student'}
      userEmail={user.email || ''}
      hasClasses={hasClasses}
      modal={modal}
    >
      {children}
    </StudentLayoutClient>
  );
}