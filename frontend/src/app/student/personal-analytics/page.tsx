import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';
import { buildStudentAnalyticsProps } from '@/utils/studentData';
import AnalyticsDashboardClient from './AnalyticsDashboardClient';

export const dynamic = 'force-dynamic';

export default async function StudentPersonalAnalytics() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  const props = await buildStudentAnalyticsProps(user, 'personal', token);

  return <AnalyticsDashboardClient {...props} />;
}
