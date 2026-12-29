import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import AdminDashboardClient from './AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  if (user.role !== 'admin') {
    redirect('/dashboard');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  const [res, analyticsRes, catalogRes, supportRes] = await Promise.all([
    apiFetch<any>('/admin/overview', { token }),
    apiFetch<any>('/admin/analytics', { token }),
    apiFetch<any>('/task-catalog?includeInactive=true', { token }),
    apiFetch<any>('/support', { token }),
  ]);
  const overview = res.success && res.data ? res.data : {};
  const analytics = analyticsRes.success && analyticsRes.data ? analyticsRes.data : null;
  const taskCatalog = catalogRes.success && Array.isArray(catalogRes.data) ? catalogRes.data : [];
  const supportMessages = supportRes.success && Array.isArray(supportRes.data) ? supportRes.data : [];

  return (
    <AdminDashboardClient
      adminName={user.name || 'Administrator'}
      stats={
        overview.stats || {
          totalUsers: 0,
          totalStudents: 0,
          totalTeachers: 0,
          pendingTeachersCount: 0,
          totalClasses: 0,
          totalAssignments: 0,
        }
      }
      users={overview.users || []}
      classes={overview.classes || []}
      assignments={overview.assignments || []}
      analytics={analytics}
      taskCatalog={taskCatalog}
      supportMessages={supportMessages}
    />
  );
}
