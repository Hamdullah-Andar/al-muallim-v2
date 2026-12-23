export const ALL_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export type Weekday = (typeof ALL_WEEKDAYS)[number];

export function isScheduledForDate(
  trackerConfig: any,
  date: Date = new Date()
): boolean {
  const days = trackerConfig?.daysOfWeek;
  if (!Array.isArray(days) || days.length === 0 || days.length >= 7) {
    return true;
  }
  const todayName = ALL_WEEKDAYS[date.getDay()];
  return days.includes(todayName);
}

export function formatDaysOfWeek(daysOfWeek?: string[] | null): string {
  if (!Array.isArray(daysOfWeek) || daysOfWeek.length === 0 || daysOfWeek.length >= 7) {
    return 'Daily';
  }
  return daysOfWeek.join(', ');
}
