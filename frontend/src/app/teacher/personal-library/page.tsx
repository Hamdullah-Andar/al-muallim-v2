import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/utils/auth';
import LibraryClient from './LibraryClient';

export const dynamic = 'force-dynamic';

export default async function TeacherPersonalLibraryPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  return (
    <LibraryClient
      user={user}
      profile={{ id: user.id, full_name: user.name, email: user.email }}
      initialResources={[]}
    />
  );
}
