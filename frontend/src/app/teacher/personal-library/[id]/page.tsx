import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import BookDetailClient from '@/app/student/personal-library/[id]/BookDetailClient';

export const dynamic = 'force-dynamic';

export default async function TeacherBookDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }> | { id: string };
  searchParams?:
    | Promise<{ [key: string]: string | string[] | undefined }>
    | { [key: string]: string | string[] | undefined };
}) {
  const resolvedParams = 'then' in params ? await params : params;
  const { id } = resolvedParams;

  const resolvedSearchParams = searchParams
    ? 'then' in searchParams
      ? await searchParams
      : searchParams
    : {};
  const assignmentId =
    typeof resolvedSearchParams?.assignmentId === 'string'
      ? resolvedSearchParams.assignmentId
      : null;
  const queryStartRoba =
    typeof resolvedSearchParams?.startRoba === 'string' &&
    !Number.isNaN(Number(resolvedSearchParams.startRoba))
      ? Number(resolvedSearchParams.startRoba)
      : null;

  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  const [bookProgRes, assignmentsRes] = await Promise.all([
    apiFetch(`/book-progress/${encodeURIComponent(id)}`, { token }),
    assignmentId
      ? apiFetch(`/assignments/student/${user.id}?scope=personal`, { token })
      : Promise.resolve({ success: false, data: [] } as any),
  ]);

  const savedProgress = bookProgRes.success ? (bookProgRes.data as any) : null;
  const startRoba = queryStartRoba ?? savedProgress?.currentPortion ?? null;

  let initialLoggedPortionsToday = 0;
  if (assignmentId) {
    const matched = (assignmentsRes.data || []).find((a: any) => a.id === assignmentId);
    initialLoggedPortionsToday = matched?.submissions?.[0]?.trackerData?.completedValue || 0;
  } else if (savedProgress?.lastReadAt) {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    if (new Date(savedProgress.lastReadAt) >= startOfToday) {
      initialLoggedPortionsToday = 1;
    }
  }

  return (
    <BookDetailClient
      bookId={id}
      user={user}
      profile={{ id: user.id, full_name: user.name, email: user.email }}
      initialAssignmentId={assignmentId}
      initialStartRoba={startRoba}
      initialBookData={null}
      initialLoggedPortionsToday={initialLoggedPortionsToday}
    />
  );
}
