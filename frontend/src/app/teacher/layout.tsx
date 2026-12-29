import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import TeacherLayoutClient from '@/components/teacher/TeacherLayoutClient';

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  if (user.role !== 'teacher' && user.role !== 'admin') {
    redirect('/dashboard');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  const classesRes = await apiFetch(`/classes?teacherId=${user.id}`, { token });
  const hasClasses = Boolean(
    classesRes.success && Array.isArray(classesRes.data) && classesRes.data.length > 0
  );

  return (
    <TeacherLayoutClient
      profileName={user.name || 'Teacher'}
      userEmail={user.email || ''}
      userRole={user.role === 'admin' ? 'Admin' : 'Teacher'}
      hasClasses={hasClasses}
    >
      {children}
    </TeacherLayoutClient>
  );
}
