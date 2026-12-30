const DAY_MS = 24 * 60 * 60 * 1000;

function startOfUtcDay(date: Date): Date {
  const day = new Date(date);
  day.setUTCHours(0, 0, 0, 0);
  return day;
}

function parseCalendarDay(value: string): Date | null {
  const day = new Date(`${value}T00:00:00.000Z`);
  // Round-trip so an overflowing day such as 02-30 is rejected, not rolled over.
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== value) {
    return null;
  }
  return day;
}

/** Unique days in ascending order, or null when any value is not a real day. */
export function parseCandidateDates(values: string[]): Date[] | null {
  const days: Date[] = [];
  for (const value of [...new Set(values)].sort()) {
    const day = parseCalendarDay(value);
    if (!day) return null;
    days.push(day);
  }
  return days;
}

/** Number of calendar days from start to end, both included. */
export function countCalendarDays(start: Date, end: Date): number {
  const span = startOfUtcDay(end).getTime() - startOfUtcDay(start).getTime();
  return span / DAY_MS + 1;
}

/** Every calendar day from start to end, both included. */
export function expandDateRange(start: Date, end: Date): Date[] {
  const first = startOfUtcDay(start).getTime();
  return Array.from(
    { length: countCalendarDays(start, end) },
    (_, index) => new Date(first + index * DAY_MS),
  );
}
