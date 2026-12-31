import { CANONICAL_WEEKDAY_ORDER } from "@/lib/event/event-time";
import {
  addCalendarDays,
  calendarDay,
  calendarDayParts,
  calendarDayToDate,
  wallClockToCalendarDay,
  type CalendarDay,
} from "@/lib/time";
import type { Weekday } from "@/types/event";

/** Seven columns; null leaves the cell blank. */
export type MonthWeek = (CalendarDay | null)[];

export interface MonthSection {
  /** Shown above the weeks. */
  heading?: string;
  weeks: MonthWeek[];
}

const FOCUS_STEP: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

export function weekdayOf(day: CalendarDay): Weekday {
  return CANONICAL_WEEKDAY_ORDER[(calendarDayToDate(day).getUTCDay() + 6) % 7];
}

export function startOfMonth(day: CalendarDay): CalendarDay {
  return calendarDay(`${day.slice(0, 7)}-01`);
}

export function addMonths(monthStart: CalendarDay, count: number): CalendarDay {
  const { year, month } = calendarDayParts(monthStart);
  return wallClockToCalendarDay(new Date(Date.UTC(year, month - 1 + count, 1)));
}

export function formatMonth(day: CalendarDay, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(calendarDayToDate(day));
}

/** Every day the weeks show, in date order. */
export function daysOfWeeks(weeks: MonthWeek[]): CalendarDay[] {
  return weeks.flat().filter((day) => day !== null);
}

/** The weeks showing a month, filled up with days of the months around it. */
export function buildMonthWeeks(
  monthStart: CalendarDay,
  weekdays: Weekday[],
): MonthWeek[] {
  const nextMonth = addMonths(monthStart, 1);
  const weeks: MonthWeek[] = [];
  let first = addCalendarDays(
    monthStart,
    -weekdays.indexOf(weekdayOf(monthStart)),
  );
  while (first < nextMonth) {
    const weekStart = first;
    weeks.push(weekdays.map((_, index) => addCalendarDays(weekStart, index)));
    first = addCalendarDays(first, 7);
  }
  return weeks;
}

/**
 * The months holding at least one of `days`, each with only the weeks that hold
 * one. A week split between two months appears in both, so no day repeats.
 */
export function buildMonthsCovering(
  days: CalendarDay[],
  weekdays: Weekday[],
): { month: CalendarDay; weeks: MonthWeek[] }[] {
  const shown = new Set(days);
  return [...new Set(days.map(startOfMonth))].sort().map((month) => ({
    month,
    weeks: buildMonthWeeks(month, weekdays)
      .map((week) =>
        week.map((day) => (day && startOfMonth(day) === month ? day : null)),
      )
      .filter((week) => week.some((day) => day && shown.has(day))),
  }));
}

function startOfWeek(week: MonthWeek): CalendarDay | null {
  const column = week.findIndex((day) => day !== null);
  const day = week[column];
  return day ? addCalendarDays(day, -column) : null;
}

/** Whether weeks were left out before the week at `index`. */
export function isWeekGap(weeks: MonthWeek[], index: number): boolean {
  if (index === 0) return false;
  const previous = startOfWeek(weeks[index - 1]);
  return (
    previous !== null &&
    startOfWeek(weeks[index]) !== addCalendarDays(previous, 7)
  );
}

/** Selectable days from one end to the other in date order, both included. */
export function daysBetween(
  days: CalendarDay[],
  from: CalendarDay,
  to: CalendarDay,
  isSelectable: (day: CalendarDay) => boolean,
): CalendarDay[] {
  const [first, last] = from <= to ? [from, to] : [to, from];
  return days.filter((day) => day >= first && day <= last && isSelectable(day));
}

/** The day an arrow key moves to, or null when it moves nowhere. */
export function focusTarget(
  days: CalendarDay[],
  from: CalendarDay,
  key: string,
  isSelectable: (day: CalendarDay) => boolean,
): CalendarDay | null {
  const step = FOCUS_STEP[key];
  if (!step) return null;

  const visible = new Set(days);
  const last = days[days.length - 1];
  let day = addCalendarDays(from, step);
  while (day >= days[0] && day <= last) {
    // Weeks can be left out, so keep going past days that are not shown.
    if (visible.has(day) && isSelectable(day)) return day;
    day = addCalendarDays(day, step);
  }
  return null;
}
