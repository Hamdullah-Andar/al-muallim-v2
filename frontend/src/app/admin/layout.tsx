import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/utils/auth';
import TopNavbar from '@/components/ui/TopNavbar';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  if (user.role !== 'admin') {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-background">
      <TopNavbar
        portalName="Admin Portal"
        userName={user.name || 'Administrator'}
        userEmail={user.email || ''}
        userRole="Admin"
      />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
