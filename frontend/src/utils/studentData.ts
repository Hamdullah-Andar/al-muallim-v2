import { apiFetch } from '@/utils/api';
import { AuthUser } from '@/utils/auth';

/**
 * Maps an Express Assignment record to the UI shape expected by student client components.
 */
export function mapAssignmentForClient(a: any) {
  const category =
    a.trackerConfig?.category ||
    (a.type === 'prayer' ? 'Prayer' : a.type === 'zikr' ? 'Zikr' : 'General');

  const target =
    a.trackerConfig?.targetCount ?? a.trackerConfig?.target ?? null;

  return {
    ...a,
    category,
    class_id: a.classId ?? null,
    created_at: a.createdAt,
    target_count: target,
    unit: a.trackerConfig?.unit || (a.type === 'zikr' ? 'Times' : undefined),
    tracking_type: a.trackerConfig?.trackingType || undefined,
    content: {
      target,
      unit: a.trackerConfig?.unit,
      trackingType: a.trackerConfig?.trackingType,
      linkedBookId: a.trackerConfig?.linkedBookId,
      externalUrl: a.trackerConfig?.externalUrl,
    },
  };
}

/**
 * Computes fractional progress in [0, 1] for a single assignment submission.
 */
export function getAssignmentFraction(assignment: any, trackerData: any): number {
  if (!trackerData) return 0;

  if (assignment.type === 'prayer') {
    const mask = trackerData.prayerMask || 0;
    const prayed = [1, 2, 4, 8, 16].filter((bit) => (mask & bit) !== 0).length;
    return prayed / 5;
  }

  if (assignment.type === 'zikr') {
    const target =
      assignment.trackerConfig?.targetCount ||
      assignment.trackerConfig?.target ||
      assignment.content?.target ||
      100;
    const current = trackerData.currentCount || 0;
    return Math.min(1, current / target);
  }

  return trackerData.isCompleted ? 1 : 0;
}

/**
 * Computes whether a submission counts as completed for a given assignment.
 */
export function isSubmissionCompleted(assignment: any, trackerData: any): boolean {
  return getAssignmentFraction(assignment, trackerData) >= 1;
}

/**
 * Builds today's progress entries for AssignmentsClient from Express assignments.
 */
export function mapAssignmentsWithTodayProgress(rawAssignments: any[]) {
  const assignments = rawAssignments.map(mapAssignmentForClient);

  const initialProgress = assignments.map((a: any) => {
    const sub = a.submissions?.[0];
    const td = sub?.trackerData;

    return {
      assignment_id: a.id,
      completed_value:
        td?.prayerMask ?? td?.currentCount ?? td?.completedValue ?? 0,
      is_completed: isSubmissionCompleted(a, td),
      starting_point: 1,
      past_completed_sum: 0,
    };
  });

  return { assignments, initialProgress };
}

/**
 * Fetches Express enrollments and builds classMap keyed by classId.
 */
export async function getStudentClassMap(userId: string, token?: string) {
  const enrollRes = await apiFetch(`/enrollments/student/${userId}`, { token });
  const enrollments: any[] =
    enrollRes.success && Array.isArray(enrollRes.data) ? enrollRes.data : [];

  const classMap: Record<string, { id: string; name: string; description: string }> = {};
  enrollments.forEach((e: any) => {
    if (e.class) {
      classMap[e.classId] = {
        id: e.classId,
        name: e.class.name || 'Class',
        description: e.class.description || '',
      };
    }
  });

  return { enrollments, classMap };
}

/**
 * Builds AnalyticsDashboardClient props from Express assignments and submissions.
 */
export async function buildStudentAnalyticsProps(
  user: AuthUser,
  scope: 'personal' | 'class',
  token?: string
) {
  const [assignmentsRes, submissionsRes] = await Promise.all([
    apiFetch(`/assignments/student/${user.id}?scope=${scope}`, { token }),
    apiFetch(`/assignments/student/${user.id}/submissions`, { token }),
  ]);

  const rawAssignments: any[] =
    assignmentsRes.success && Array.isArray(assignmentsRes.data)
      ? assignmentsRes.data
      : [];
  const assignments = rawAssignments.map(mapAssignmentForClient);
  const assignmentIds = new Set(assignments.map((a) => a.id));

  const allSubs: any[] =
    submissionsRes.success && Array.isArray(submissionsRes.data)
      ? submissionsRes.data
      : [];

  // Keep only submissions belonging to this scope's assignments
  const scopedSubs = allSubs.filter((s) => assignmentIds.has(s.assignmentId));

  // Normalize submissions into tracking records keyed by YYYY-MM-DD
  const assignmentById = new Map(assignments.map((a) => [a.id, a]));
  const normalizedProgress = scopedSubs.map((s) => {
    const a = assignmentById.get(s.assignmentId);
    const td = s.trackerData || {};
    const dateStr = new Date(s.submittedAt || s.updatedAt || Date.now())
      .toISOString()
      .split('T')[0];

    return {
      assignment_id: s.assignmentId,
      tracking_date: dateStr,
      completed_value:
        td.prayerMask ?? td.currentCount ?? td.completedValue ?? 0,
      is_completed: a ? isSubmissionCompleted(a, td) : Boolean(td.isCompleted),
      fraction: a ? getAssignmentFraction(a, td) : (td.isCompleted ? 1 : 0),
      progress_data: td.senses || td,
    };
  });

  // Also include today's synced submissions directly from assignments response
  const todayStr = new Date().toISOString().split('T')[0];
  assignments.forEach((a) => {
    const sub = a.submissions?.[0];
    if (!sub?.trackerData) return;
    const alreadyExists = normalizedProgress.some(
      (p) => p.assignment_id === a.id && p.tracking_date === todayStr
    );
    if (!alreadyExists) {
      normalizedProgress.push({
        assignment_id: a.id,
        tracking_date: todayStr,
        completed_value:
          sub.trackerData.prayerMask ??
          sub.trackerData.currentCount ??
          sub.trackerData.completedValue ??
          0,
        is_completed: isSubmissionCompleted(a, sub.trackerData),
        fraction: getAssignmentFraction(a, sub.trackerData),
        progress_data: sub.trackerData.senses || sub.trackerData,
      });
    }
  });

  // --- Prayer stats (Last 7 days) ---
  const prayerIds = new Set(
    assignments.filter((a) => a.type === 'prayer').map((a) => a.id)
  );
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sevenDaysStr = sevenDaysAgo.toISOString().split('T')[0];

  let totalPrayersTracked = 0;
  normalizedProgress.forEach((p) => {
    if (prayerIds.has(p.assignment_id) && p.tracking_date >= sevenDaysStr) {
      const mask = p.completed_value || 0;
      totalPrayersTracked += [1, 2, 4, 8, 16].filter((b) => (mask & b) !== 0).length;
    }
  });

  const prayerTarget = 35;
  const prayerPercentage = Math.min(
    Math.round((totalPrayersTracked / prayerTarget) * 100),
    100
  );

  const daysOfWeekNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const prayerHistory = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const dayProg = normalizedProgress.find(
      (p) => prayerIds.has(p.assignment_id) && p.tracking_date === dateStr
    );
    const mask = dayProg?.completed_value || 0;
    prayerHistory.push({
      date: dateStr,
      day: daysOfWeekNames[d.getDay()],
      fajr: (mask & 1) !== 0,
      dhuhr: (mask & 2) !== 0,
      asr: (mask & 4) !== 0,
      maghrib: (mask & 8) !== 0,
      isha: (mask & 16) !== 0,
      total: [1, 2, 4, 8, 16].filter((b) => (mask & b) !== 0).length,
    });
  }

  const prayerStats = {
    totalTracked: totalPrayersTracked,
    target: prayerTarget,
    percentage: Number.isNaN(prayerPercentage) ? 0 : prayerPercentage,
    congregation: Math.round(totalPrayersTracked * 0.65),
    history: prayerHistory,
  };

  // --- Zikr stats ---
  const zikrStats = assignments
    .filter((a) => a.type === 'zikr')
    .map((z) => {
      const totalCount = normalizedProgress
        .filter((p) => p.assignment_id === z.id && p.tracking_date >= sevenDaysStr)
        .reduce((sum, p) => sum + (p.completed_value || 0), 0);
      return { name: z.title, count: totalCount };
    });

  // --- 7-day chart & consistency matrix ---
  const daysOfWeek = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const chartData = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const completedOnDay = normalizedProgress.filter(
      (p) => p.tracking_date === dateStr && p.is_completed
    ).length;
    const totalPossible = assignments.length || 1;
    chartData.push({
      day: daysOfWeek[d.getDay()],
      score: Math.round((completedOnDay / totalPossible) * 100),
    });
  }

  const activityMap: Record<string, number> = {};
  normalizedProgress.forEach((p) => {
    if (p.is_completed) {
      activityMap[p.tracking_date] = (activityMap[p.tracking_date] || 0) + 1;
    }
  });

  // --- Streak & XP ---
  const completedTasks = normalizedProgress.filter((p) => p.is_completed).length;
  const xp = completedTasks * 10;
  const currentStreak = activityMap[todayStr] ? 1 : 0;

  const uniqueDatesThisWeek = new Set(
    normalizedProgress
      .filter((p) => p.is_completed && p.tracking_date >= sevenDaysStr)
      .map((p) => p.tracking_date)
  );
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
  const fourteenDaysAgoStr = fourteenDaysAgo.toISOString().split('T')[0];
  const uniqueDatesLastWeek = new Set(
    normalizedProgress
      .filter(
        (p) =>
          p.is_completed &&
          p.tracking_date >= fourteenDaysAgoStr &&
          p.tracking_date < sevenDaysStr
      )
      .map((p) => p.tracking_date)
  );

  const diff = uniqueDatesThisWeek.size - uniqueDatesLastWeek.size;
  const streakDiffText =
    diff > 0
      ? `+${diff} days vs last week`
      : diff === 0
      ? 'Consistent with last week'
      : `${diff} days vs last week`;

  const uniqueActiveDaysCount =
    new Set(normalizedProgress.map((p) => p.tracking_date)).size || 1;
  const totalFractionalProgress = normalizedProgress.reduce(
    (sum, p) => sum + (p.fraction || 0),
    0
  );
  const expectedTotalTasks = assignments.length * uniqueActiveDaysCount;
  const overallCompletion =
    expectedTotalTasks > 0
      ? Math.min(Math.round((totalFractionalProgress / expectedTotalTasks) * 100), 100)
      : 0;

  // --- Spiritual Pillar Analytics ---
  const getScoreText = (rate: number) =>
    rate >= 90
      ? `Excellent (${rate}%)`
      : rate >= 80
      ? `Very Good (${rate}%)`
      : rate >= 70
      ? `Good (${rate}%)`
      : `Developing (${rate}%)`;

  const nawafilAssignments = assignments.filter(
    (a) =>
      a.type === 'prayer' ||
      a.title?.toLowerCase().includes('nawafil') ||
      a.title?.toLowerCase().includes('sunnah')
  );
  const nawafilCount = normalizedProgress.filter(
    (p) => nawafilAssignments.some((na) => na.id === p.assignment_id) && p.is_completed
  ).length;
  const nawafilRate =
    nawafilAssignments.length > 0
      ? Math.min(Math.round((nawafilCount / (nawafilAssignments.length * 7)) * 100), 100)
      : 0;

  const quranAssignments = assignments.filter(
    (a) =>
      a.category === 'Reading' ||
      a.title?.toLowerCase().includes('quran') ||
      a.title?.toLowerCase().includes('read') ||
      a.title?.toLowerCase().includes('recit')
  );
  const quranCount = normalizedProgress.filter(
    (p) => quranAssignments.some((qa) => qa.id === p.assignment_id) && p.is_completed
  ).length;
  const quranRate =
    quranAssignments.length > 0
      ? Math.min(Math.round((quranCount / (quranAssignments.length * 7)) * 100), 100)
      : 0;

  const zikrRate =
    zikrStats.length > 0
      ? Math.min(
          Math.round((zikrStats.reduce((acc, z) => acc + z.count, 0) / 1500) * 100),
          100
        )
      : 0;

  const displaySubjects = [
    {
      title: 'Nawafil & Sunnahs',
      score: getScoreText(nawafilRate),
      icon: '🌙',
      description: 'Voluntary & night prayers',
    },
    {
      title: 'Quran Recitation',
      score: getScoreText(quranRate),
      icon: '📖',
      description: 'Daily reading & reflection',
    },
    {
      title: 'Guarding Senses',
      score: getScoreText(0),
      icon: '🛡️',
      description: 'Munkarat purity score',
    },
    {
      title: 'Daily Adhkar',
      score: getScoreText(zikrRate),
      icon: '📿',
      description: 'Remembrance & Duas',
    },
  ];

  const customAssignments = assignments
    .filter((a) => a.type !== 'prayer' && a.type !== 'zikr' && a.category !== 'Munkarat')
    .map((a) => {
      const completedThisWeek = normalizedProgress.filter(
        (p) =>
          p.assignment_id === a.id &&
          p.tracking_date >= sevenDaysStr &&
          p.is_completed
      ).length;
      const totalCompleted = normalizedProgress.filter(
        (p) => p.assignment_id === a.id && p.is_completed
      ).length;

      return {
        id: a.id,
        title: a.title,
        category: a.category || 'General',
        completedThisWeek,
        totalCompleted,
        percentage: Math.min(Math.round((completedThisWeek / 7) * 100), 100),
        icon: '✨',
      };
    });

  return {
    userId: user.id,
    userName: user.name || 'Student',
    currentStreak,
    streakDiffText,
    overallCompletion,
    xp,
    chartData,
    prayerStats,
    zikrStats,
    calendarData: activityMap,
    displaySubjects,
    customAssignments,
  };
}
