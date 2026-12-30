import type { CalendarDay } from "@/lib/time";

/** Flip each picked day on its own. */
export function toggleDates(
  dates: CalendarDay[],
  picked: CalendarDay[],
): CalendarDay[] {
  const next = new Set(dates);
  for (const day of picked) {
    if (!next.delete(day)) next.add(day);
  }
  return [...next].sort();
}

/** Select the whole group, or clear it when all of it is already selected. */
export function toggleAllDates(
  dates: CalendarDay[],
  days: CalendarDay[],
): CalendarDay[] {
  const selected = new Set(dates);
  const missing = days.filter((day) => !selected.has(day));
  return toggleDates(dates, missing.length > 0 ? missing : days);
}
