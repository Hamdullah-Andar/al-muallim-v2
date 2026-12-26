import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Link from 'next/link';
import PageHeader from '@/components/ui/PageHeader';
import ZikrTrackerRow from '@/components/ui/ZikrTrackerRow';
import AcademicTaskCard from '@/components/ui/AcademicTaskCard';
import MankiratTracker from '@/components/ui/MankiratTracker';
import DailyPrayersCard from '@/components/ui/DailyPrayersCard';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import { getNextPrayer } from '@/utils/prayerTimes';
import { isScheduledForDate } from '@/utils/weekdays';

export const dynamic = 'force-dynamic';

export default async function ClassDashboard() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  // 1. Fetch student's enrollments (ordered by enrolledAt DESC)
  const enrollRes = await apiFetch(`/enrollments/student/${user.id}`, { token });
  const enrollments: any[] =
    enrollRes.success && Array.isArray(enrollRes.data) ? enrollRes.data : [];

  const activeEnrollments = enrollments.filter(
    (e: any) => e.status === 'active' && e.class && e.class.isActive !== false
  );

  // Latest active joined class (first item due to DESC ordering)
  const latestClass = activeEnrollments[0]?.class || null;

  // All joined classes for the Joined Classes grid
  const joinedClasses = enrollments
    .filter((e: any) => e.class)
    .map((e: any) => ({
      ...e.class,
      enrollmentStatus: e.status,
    }));

  // 2. Fetch assignments ONLY for the latest active class
  let assignments: any[] = [];
  if (latestClass) {
    const assignmentsRes = await apiFetch(
      `/assignments/student/${user.id}?scope=class&classId=${latestClass.id}`,
      { token }
    );
    const allClassAssignments: any[] =
      assignmentsRes.success && Array.isArray(assignmentsRes.data)
        ? assignmentsRes.data
        : [];
    const today = new Date();
    assignments = allClassAssignments.filter((a) => isScheduledForDate(a.trackerConfig, today));
  }

  // 3. Helper to extract saved submission progress for any assignment
  const getProgress = (assignment: any) => {
    const sub = assignment.submissions?.[0];
    if (!sub || !sub.trackerData) return null;

    const target =
      assignment.trackerConfig?.targetCount ||
      assignment.trackerConfig?.target ||
      assignment.content?.target ||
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
      progress_data: sub.trackerData.senses || sub.trackerData,
    };
  };

  // Separate Prayer and Non-Prayer assignments
  const prayerAssignment = assignments.find((a) => a.type === 'prayer');
  const nonPrayerAssignments = assignments.filter((a) => a.type !== 'prayer');

  const leftAssignments = nonPrayerAssignments.filter((_, idx) => idx % 2 === 0);
  const rightAssignments = nonPrayerAssignments.filter((_, idx) => idx % 2 === 1);

  const renderAssignmentCard = (assignment: any) => {
    const categoryLower = (assignment.trackerConfig?.category || '').toLowerCase();
    const isPercentage =
      assignment.trackerConfig?.trackingType === 'percentage' || categoryLower === 'munkarat';
    const initialProgress = getProgress(assignment);

    if (isPercentage) {
      return (
        <MankiratTracker
          key={assignment.id}
          assignment={assignment}
          initialProgress={initialProgress}
        />
      );
    }
    if (assignment.type === 'zikr') {
      return (
        <ZikrTrackerRow
          key={assignment.id}
          assignment={assignment}
          initialProgress={initialProgress}
        />
      );
    }
    return (
      <AcademicTaskCard
        key={assignment.id}
        assignment={assignment}
        initialProgress={initialProgress}
      />
    );
  };

  // 4. Fetch Quiz Attempts for the Active Class & High-Level Stats
  const quizEndpoint = latestClass
    ? `/quizzes/student/${user.id}/attempts?classId=${latestClass.id}`
    : `/quizzes/student/${user.id}/attempts`;
  const quizAttemptsRes = await apiFetch(quizEndpoint, { token });
  const quizAttempts: any[] =
    quizAttemptsRes.success && Array.isArray(quizAttemptsRes.data)
      ? quizAttemptsRes.data
      : [];

  const totalTasks = assignments.length;

  // Calculate accurate fractional completion progress for all assignments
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

  const completedTasksToday = assignments.filter((a) => {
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

  const nextPrayer = await getNextPrayer();

  return (
    <div className="w-full max-w-[1400px] mx-auto animate-in fade-in duration-500 font-sans">
      {/* 1. Header Row */}
      <PageHeader
        breadcrumb="ACADEMY CLASSES / DASHBOARD"
        title={`Assalamu Alaikum, ${user.name.split(' ')[0]}`}
        subtitle={
          latestClass
            ? `Active Classroom: ${latestClass.name}`
            : 'Join a classroom using a 6-digit key to view teacher assignments.'
        }
      />

      {/* 2. Top Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        <div className="bg-white dark:bg-black/40 p-4 md:p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm flex items-center justify-between border-l-8 border-l-[#0a6c4c]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#bdf3df] flex items-center justify-center text-primary-800 shrink-0">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.66 11.2C17.43 10.9 17.15 10.64 16.89 10.38C16.22 9.78 15.46 9.35 14.82 8.72C13.33 7.26 13.07 4.8 13.56 2.84C13.65 2.5 13.31 2.19 13.01 2.36C12.19 2.84 11.45 3.48 10.84 4.2C8.75 6.64 8.04 9.94 8.72 13C8.77 13.25 8.44 13.43 8.24 13.26C7.54 12.65 7.04 11.85 6.77 10.96C6.68 10.65 6.22 10.64 6.09 10.93C5.1 13.24 5.37 16.03 6.94 18.06C8.21 19.7 10.02 20.72 12.03 20.93C15.11 21.25 18.23 19.52 19.5 16.66C20.31 14.86 19.56 12.65 17.66 11.2V11.2Z" />
              </svg>
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-0.5">
                Completed Quizzes
              </p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                {quizAttempts.length} Quizzes
              </h3>
            </div>
          </div>
          {completedTasksToday > 0 && (
            <div className="text-sm font-bold text-primary-800">+{completedTasksToday} today</div>
          )}
        </div>

        <div className="bg-white dark:bg-black/40 p-4 md:p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm flex items-center justify-between border-l-8 border-l-[#0a6c4c]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 shrink-0">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div>
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-0.5">
                Overall Completion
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

      {/* 3. Two Columns for Latest Active Class Daily Assignments */}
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
              <p className="text-gray-500 text-sm">No tasks assigned for today.</p>
            </div>
          ) : (
            <div className="space-y-4">{leftAssignments.map(renderAssignmentCard)}</div>
          )}
        </div>

        <div className="space-y-6">
          <div className="flex justify-between items-end mb-4 border-b border-gray-100 pb-2">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Daily Assignments (Part 2)
            </h2>
            <Link href="/student/assignments" className="text-xs font-bold text-primary-600 hover:underline">
              View All
            </Link>
          </div>

          {rightAssignments.length === 0 ? (
            <div className="bg-white dark:bg-black/40 p-8 rounded-3xl text-center border border-dashed border-black/10 dark:border-white/10">
              <p className="text-gray-500 text-sm">No more tasks assigned for today.</p>
            </div>
          ) : (
            <div className="space-y-4">{rightAssignments.map(renderAssignmentCard)}</div>
          )}
        </div>
      </div>

      {/* 4. Joined Classes Grid */}
      <div>
        <div className="flex justify-between items-end mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Joined Classes</h2>
        </div>

        {joinedClasses.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Link
              href="/student/join"
              className="border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-[24px] p-8 flex flex-col items-center justify-center text-gray-400 hover:text-primary-600 hover:border-primary-200 hover:bg-primary-50/50 transition-all h-[320px]"
            >
              <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-900 flex items-center justify-center mb-4">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <h3 className="font-bold text-gray-900 dark:text-white">Join a Classroom</h3>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {joinedClasses.map((c: any) => {
              const isLatest = latestClass?.id === c.id;
              const isArchived = c.isActive === false;

              return (
                <div
                  key={c.id}
                  className={`bg-white dark:bg-black/40 rounded-[24px] border border-black/5 dark:border-white/5 shadow-sm overflow-hidden flex flex-col group hover:shadow-md transition-all h-[320px] ${isArchived ? 'opacity-85' : ''}`}
                >
                  <div className="h-40 relative overflow-hidden bg-gradient-to-br from-[#234343] to-[#092B2B] flex items-center justify-center">
                    <span className="text-white/90 font-bold text-xl tracking-tight px-4 text-center line-clamp-1">
                      {c.category || 'Quranic Studies'}
                    </span>
                    <div className="absolute bottom-4 left-4 flex gap-2">
                      {isArchived ? (
                        <span className="bg-amber-500/90 text-white text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider shadow-sm">
                          🔒 Archived / Closed
                        </span>
                      ) : (
                        <span className="bg-[#bdf3df] text-[#0a6c4c] text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-sm">
                          {isLatest ? 'Active Focus' : 'Enrolled'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-6 flex-grow flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-lg mb-1 group-hover:text-primary-600 transition-colors">
                        {c.name}
                      </h3>
                      <p className="text-xs text-gray-500 line-clamp-2">
                        {c.description || `Academic Year ${c.academicYear || '2026-2027'}`}
                      </p>
                    </div>

                    <div className="mt-4 flex justify-between items-center">
                      <span className="text-xs font-mono font-bold text-gray-400">
                        {c.classCode}
                      </span>
                      <Link
                        href={`/student/class/${c.id}`}
                        className="text-xs font-bold text-gray-900 dark:text-white group-hover:text-primary-600 transition-colors flex items-center gap-1"
                      >
                        {isArchived ? 'View Closed Class' : 'Enter Class'}
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
                        </svg>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}

            <Link
              href="/student/join"
              className="border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-[24px] p-8 flex flex-col items-center justify-center text-gray-400 hover:text-primary-600 hover:border-primary-200 hover:bg-primary-50/50 transition-all h-[320px]"
            >
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-500 dark:bg-blue-900/30 flex items-center justify-center mb-4 border border-blue-100">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <h3 className="font-bold text-gray-900 dark:text-white">Browse More Classes</h3>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}