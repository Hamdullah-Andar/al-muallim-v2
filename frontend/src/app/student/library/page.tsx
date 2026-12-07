import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import LibraryClient from './LibraryClient';

export const dynamic = 'force-dynamic';

export default async function StudentLibraryPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  const bookProgRes = await apiFetch('/book-progress', { token });
  const rawBookProgress: any[] =
    bookProgRes.success && Array.isArray(bookProgRes.data) ? bookProgRes.data : [];

  const bookProgress = rawBookProgress.map((bp: any) => ({
    book_id: bp.bookId,
    completed_portions: bp.completedPortions,
    current_page: bp.currentPortion,
    last_read_at: bp.lastReadAt,
  }));

  return (
    <LibraryClient
      user={user}
      profile={{ id: user.id, full_name: user.name, email: user.email }}
      initialResources={[]}
      bookProgress={bookProgress}
      studentProgress={[]}
    />
  );
}
