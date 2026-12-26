import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import { getAssignmentFraction } from '@/utils/studentData';
import { getNextPrayer } from '@/utils/prayerTimes';
import PageHeader from '@/components/ui/PageHeader';
import AcademicTaskCard from '@/components/ui/AcademicTaskCard';
import ZikrTrackerRow from '@/components/ui/ZikrTrackerRow';
import DailyPrayersCard from '@/components/ui/DailyPrayersCard';
import CreateHabitButton from '@/components/student/CreateHabitButton';
import CreateClassModal from '@/components/CreateClassModal';

export const dynamic = 'force-dynamic';

export default async function TeacherDashboard() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  const [classesRes, assignmentsRes] = await Promise.all([
    apiFetch(`/classes?teacherId=${user.id}`, { token }),
    apiFetch(`/assignments/student/${user.id}?scope=personal`, { token }),
  ]);

  const teacherClasses: any[] =
    classesRes.success && Array.isArray(classesRes.data) ? classesRes.data : [];
  const assignments: any[] =
    assignmentsRes.success && Array.isArray(assignmentsRes.data) ? assignmentsRes.data : [];

  const prayerAssignment = assignments.find((a) => a.type === 'prayer');
  const nonPrayerAssignments = assignments.filter((a) => a.type !== 'prayer');
  const leftAssignments = nonPrayerAssignments.filter((_, idx) => idx % 2 === 0);
  const rightAssignments = nonPrayerAssignments.filter((_, idx) => idx % 2 === 1);

  const getProgress = (assignment: any) => {
    const sub = assignment.submissions?.[0];
    if (!sub || !sub.trackerData) return null;

    const target =
      assignment.trackerConfig?.targetCount ||
      assignment.trackerConfig?.target ||
      100;
    const isCompleted =
      assignment.type === 'zikr'
        ? (sub.trackerData.currentCount || 0) >= target
        : Boolean(sub.trackerData.isCompleted);

    return {
      completed_value:
        sub.trackerData.prayerMask ??
        sub.trackerData.currentCount ??
        sub.trackerData.completedValue ??
        0,
      is_completed: isCompleted,
    };
  };

  const totalTasks = assignments.length;
  const totalProgress = assignments.reduce(
    (sum, a) => sum + getAssignmentFraction(a, a.submissions?.[0]?.trackerData),
    0
  );
  const completionPercentage =
    totalTasks === 0 ? 0 : Math.round((totalProgress / totalTasks) * 100);
  const currentStreak = totalProgress > 0 ? 1 : 0;
  const nextPrayer = await getNextPrayer();

  return (
    <div className="w-full max-w-[1400px] mx-auto animate-in fade-in duration-500 font-sans min-w-0">
      <PageHeader
        breadcrumb="TEACHER PORTAL / TAQWA SPACE"
        title={`Assalamu Alaikum, ${user.name.split(' ')[0] || 'Teacher'}`}
        subtitle="Welcome to your Personal Taqwa Space."
        actions={
          <div className="flex items-center gap-3">
            <CreateHabitButton books={[]} />
            <CreateClassModal />
          </div>
        }
      />

      {/* Top Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        <div className="bg-white dark:bg-black/40 p-4 md:p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm flex items-center justify-between border-l-8 border-l-[#0a6c4c]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#bdf3df] flex items-center justify-center text-primary-800 shrink-0">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.66 11.2C17.43 10.9 17.15 10.64 16.89 10.38C16.22 9.78 15.46 9.35 14.82 8.72C13.33 7.26 13.07 4.8 13.56 2.84C13.65 2.5 13.31 2.19 13.01 2.36C12.19 2.84 11.45 3.48 10.84 4.2C8.75 6.64 8.04 9.94 8.72 13C8.77 13.25 8.44 13.43 8.24 13.26C7.54 12.65 7.04 11.85 6.77 10.96C6.68 10.65 6.22 10.64 6.09 10.93C5.1 13.24 5.37 16.03 6.94 18.06C8.21 19.7 10.02 20.72 12.03 20.93C15.11 14.86 19.56 12.65 17.66 11.2V11.2Z" />
              </svg>
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-0.5">
                Daily Streak
              </p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                {currentStreak} {currentStreak === 1 ? 'Day' : 'Days'}
              </h3>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-black/40 p-4 md:p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm flex items-center justify-between border-l-8 border-l-sky-500">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-sky-100 dark:bg-sky-900/30 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">
                Overall Completion
              </p>
              <h3 className="text-3xl font-bold text-gray-900 dark:text-white">
                {completionPercentage}%
              </h3>
            </div>
          </div>

          <div className="w-32 sm:w-48 h-3 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0a6c4c] rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${completionPercentage}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Daily Prayers */}
      {prayerAssignment && (
        <DailyPrayersCard
          assignment={prayerAssignment}
          initialProgress={getProgress(prayerAssignment)}
          nextPrayer={nextPrayer}
        />
      )}

      {/* Personal Habits Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        <div className="space-y-6">
          <div className="flex justify-between items-end mb-4 border-b border-gray-100 pb-2">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Daily Assignments (Part 1)
            </h2>
            <span className="text-xs font-bold text-gray-400">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
              })}
            </span>
          </div>

          {leftAssignments.length === 0 ? (
            <div className="bg-white dark:bg-black/40 p-8 rounded-3xl text-center border border-dashed border-black/10 dark:border-white/10">
              <p className="text-gray-500 text-sm">No personal habits logged yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {leftAssignments.map((assignment) =>
                assignment.type === 'zikr' ? (
                  <ZikrTrackerRow
                    key={assignment.id}
                    assignment={assignment}
                    initialProgress={getProgress(assignment)}
                  />
                ) : (
                  <AcademicTaskCard
                    key={assignment.id}
                    assignment={assignment}
                    initialProgress={getProgress(assignment)}
                  />
                )
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="flex justify-between items-end mb-4 border-b border-gray-100 pb-2">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Daily Assignments (Part 2)
            </h2>
            <Link href="/teacher/habits" className="text-xs font-bold text-primary-600 hover:underline">
              View All
            </Link>
          </div>

          {rightAssignments.length === 0 ? (
            <div className="bg-white dark:bg-black/40 p-8 rounded-3xl text-center border border-dashed border-black/10 dark:border-white/10">
              <p className="text-gray-500 text-sm">No more personal habits yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {rightAssignments.map((assignment) =>
                assignment.type === 'zikr' ? (
                  <ZikrTrackerRow
                    key={assignment.id}
                    assignment={assignment}
                    initialProgress={getProgress(assignment)}
                  />
                ) : (
                  <AcademicTaskCard
                    key={assignment.id}
                    assignment={assignment}
                    initialProgress={getProgress(assignment)}
                  />
                )
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quick Classrooms Summary */}
      {teacherClasses.length > 0 && (
        <div className="bg-white dark:bg-black/40 p-6 rounded-[24px] border border-black/5 dark:border-white/5 shadow-sm flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg text-gray-900 dark:text-white">
              You manage {teacherClasses.length} {teacherClasses.length === 1 ? 'Classroom' : 'Classrooms'}
            </h3>
            <p className="text-sm text-gray-500">
              Open Academy Classes to manage rosters, 6-digit join keys, and assignments.
            </p>
          </div>
          <Link
            href="/teacher/class-dashboard"
            className="px-5 py-2.5 bg-[#092B2B] hover:bg-[#0a3838] text-white rounded-xl font-bold text-sm transition-all"
          >
            Go to Class Dashboard →
          </Link>
        </div>
      )}
    </div>
  );
}
