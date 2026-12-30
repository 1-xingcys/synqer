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

/** Seven consecutive days. */
export type MonthWeek = CalendarDay[];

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

/** Selectable days from one end to the other in date order, both included. */
export function daysBetween(
  weeks: MonthWeek[],
  from: CalendarDay,
  to: CalendarDay,
  isSelectable: (day: CalendarDay) => boolean,
): CalendarDay[] {
  const [first, last] = from <= to ? [from, to] : [to, from];
  return weeks
    .flat()
    .filter((day) => day >= first && day <= last && isSelectable(day));
}

/** The day an arrow key moves to, or null when it moves nowhere. */
export function focusTarget(
  weeks: MonthWeek[],
  from: CalendarDay,
  key: string,
  isSelectable: (day: CalendarDay) => boolean,
): CalendarDay | null {
  const step = FOCUS_STEP[key];
  if (!step) return null;

  const visible = new Set(weeks.flat());
  let day = addCalendarDays(from, step);
  while (visible.has(day)) {
    if (isSelectable(day)) return day;
    day = addCalendarDays(day, step);
  }
  return null;
}
