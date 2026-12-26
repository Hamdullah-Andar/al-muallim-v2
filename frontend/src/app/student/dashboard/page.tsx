import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import PageHeader from '@/components/ui/PageHeader';
import DailyPrayersCard from '@/components/ui/DailyPrayersCard';
import ZikrTrackerRow from '@/components/ui/ZikrTrackerRow';
import AcademicTaskCard from '@/components/ui/AcademicTaskCard';
import MankiratTracker from '@/components/ui/MankiratTracker';
import CreateHabitButton from '@/components/student/CreateHabitButton';
import { getNextPrayer } from '@/utils/prayerTimes';
import { isScheduledForDate } from '@/utils/weekdays';

export const dynamic = 'force-dynamic';

export default async function StudentDashboard() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  // 1. Fetch Student's PERSONAL habits from Express API
  const assignmentsRes = await apiFetch(`/assignments/student/${user.id}?scope=personal`, { token });
  const allPersonalAssignments: any[] = (assignmentsRes.success && assignmentsRes.data) ? assignmentsRes.data : [];
  const today = new Date();
  const assignments: any[] = allPersonalAssignments.filter((a) => isScheduledForDate(a.trackerConfig, today));

  // Separate Prayer and Non-Prayer assignments
  const prayerAssignment = assignments.find((a) => a.type === 'prayer');
  const nonPrayerAssignments = assignments.filter((a) => a.type !== 'prayer');

  const leftAssignments = nonPrayerAssignments.filter((_, idx) => idx % 2 === 0);
  const rightAssignments = nonPrayerAssignments.filter((_, idx) => idx % 2 === 1);

  // 2. Personal Habits & Fractional Completion Progress
  const totalTasks = assignments.length;

  const totalProgress = assignments.reduce((acc, a) => {
    const sub = a.submissions?.[0];
    if (!sub || !sub.trackerData) return acc;

    if (a.type === 'prayer') {
      const mask = sub.trackerData.prayerMask || 0;
      const prayed = [1, 2, 4, 8, 16].filter((bit) => (mask & bit) !== 0).length;
      return acc + prayed / 5;
    }

    if (a.type === 'zikr') {
      const target =
        a.trackerConfig?.targetCount || a.trackerConfig?.target || a.content?.target || 100;
      const current = sub.trackerData.currentCount || 0;
      return acc + Math.min(1, current / target);
    }

    return acc + (sub.trackerData.isCompleted ? 1 : 0);
  }, 0);

  const completionPercentage =
    totalTasks === 0 ? 0 : Math.round((totalProgress / totalTasks) * 100);

  const completedTasks = assignments.filter((a) => {
    const sub = a.submissions?.[0];
    if (!sub || !sub.trackerData) return false;

    if (a.type === 'prayer') {
      const mask = sub.trackerData.prayerMask || 0;
      return (mask & 31) === 31;
    }

    if (a.type === 'zikr') {
      const target =
        a.trackerConfig?.targetCount || a.trackerConfig?.target || a.content?.target || 100;
      return (sub.trackerData.currentCount || 0) >= target;
    }

    return Boolean(sub.trackerData.isCompleted);
  }).length;

  const currentStreak = totalProgress > 0 ? 1 : 0;
  const nextPrayer = await getNextPrayer();

  // Helper to extract saved submission progress for any assignment
  const getProgress = (assignment: any) => {
    const sub = assignment.submissions?.[0];
    if (!sub || !sub.trackerData) return null;

    const target = assignment.trackerConfig?.target || assignment.content?.target || 100;
    const isCompleted =
      assignment.type === 'zikr'
        ? (sub.trackerData.currentCount || 0) >= target
        : Boolean(sub.trackerData.isCompleted);

    return {
      completed_value: sub.trackerData.prayerMask ?? sub.trackerData.currentCount ?? sub.trackerData.completedValue ?? 0,
      is_completed: isCompleted,
    };
  };

  return (
    <div className="w-full max-w-[1400px] mx-auto animate-fade-in">
      {/* 1. Header with greeting and Create Habit modal trigger */}
      <PageHeader
        breadcrumb="STUDENT PORTAL / TAQWA SPACE"
        title={`Assalamu Alaikum, ${user.name.split(' ')[0]}`}
        subtitle="Keep up your daily prayers, Qur'an recitation, and academic progress."
        actions={<CreateHabitButton />}
      />

      {/* 2. Top Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        {/* Streak Card */}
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
          {completedTasks > 0 && (
            <div className="text-sm font-bold text-primary-800">+{completedTasks} today</div>
          )}
        </div>

        {/* Completion Card */}
        <div className="bg-white dark:bg-black/40 p-4 md:p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm flex items-center justify-between border-l-8 border-l-sky-500">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-sky-100 dark:bg-sky-900/30 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-0.5">
                Assignment Completion
              </p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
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

      {/* 2.5 Daily Prayers Full Width Card */}
      {prayerAssignment && (
        <DailyPrayersCard
          assignment={prayerAssignment}
          initialProgress={getProgress(prayerAssignment)}
          nextPrayer={nextPrayer}
        />
      )}

      {/* 3. The Two Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* LEFT COLUMN */}
        <div className="space-y-6">
          <div className="flex justify-between items-end mb-4 border-b border-gray-100 dark:border-white/10 pb-2">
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
              <p className="text-gray-500 text-sm">No tasks assigned for today.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {leftAssignments.map((assignment) => {
                const catLower = (assignment.trackerConfig?.category || '').toLowerCase();
                const isPct = assignment.trackerConfig?.trackingType === 'percentage' || catLower === 'munkarat';
                if (isPct) {
                  return <MankiratTracker key={assignment.id} assignment={assignment} initialProgress={getProgress(assignment)} />;
                }
                return assignment.type === 'zikr' ? (
                  <ZikrTrackerRow key={assignment.id} assignment={assignment} initialProgress={getProgress(assignment)} />
                ) : (
                  <AcademicTaskCard key={assignment.id} assignment={assignment} initialProgress={getProgress(assignment)} />
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-6">
          <div className="flex justify-between items-end mb-4 border-b border-gray-100 dark:border-white/10 pb-2">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Daily Assignments (Part 2)
            </h2>
            <a href="/student/assignments" className="text-xs font-bold text-primary-600 hover:underline">
              View All
            </a>
          </div>

          {rightAssignments.length === 0 ? (
            <div className="bg-white dark:bg-black/40 p-8 rounded-3xl text-center border border-dashed border-black/10 dark:border-white/10">
              <p className="text-gray-500 text-sm">No more tasks assigned for today.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {rightAssignments.map((assignment) => {
                const catLower = (assignment.trackerConfig?.category || '').toLowerCase();
                const isPct = assignment.trackerConfig?.trackingType === 'percentage' || catLower === 'munkarat';
                if (isPct) {
                  return <MankiratTracker key={assignment.id} assignment={assignment} initialProgress={getProgress(assignment)} />;
                }
                return assignment.type === 'zikr' ? (
                  <ZikrTrackerRow key={assignment.id} assignment={assignment} initialProgress={getProgress(assignment)} />
                ) : (
                  <AcademicTaskCard key={assignment.id} assignment={assignment} initialProgress={getProgress(assignment)} />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}