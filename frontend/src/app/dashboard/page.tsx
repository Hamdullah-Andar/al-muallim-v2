import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function DashboardRouter() {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  const role = cookieStore.get('userRole')?.value;

  if (!token) {
    redirect('/login');
  }

  // Redirect to the correct portal based on role!
  if (role === 'admin') {
    redirect('/admin/dashboard');
  } else if (role === 'teacher') {
    redirect('/teacher/dashboard');
  } else {
    redirect('/student/dashboard');
  }
}