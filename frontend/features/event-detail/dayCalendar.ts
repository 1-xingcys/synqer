import {
  buildMonthsCovering,
  formatMonth,
  type MonthSection,
} from "@/components/month-calendar";
import { SUNDAY_FIRST_WEEKDAYS } from "@/lib/event/event-time";
import { axisDateToCalendarDay, type CalendarDay } from "@/lib/time";
import type { TimeSlot } from "@/components/time-grid/types";

/** An all-day event laid out by month, with the one slot behind each day. */
export interface DayCalendar {
  slotIdByDay: Map<CalendarDay, string>;
  sections: MonthSection[];
  /** The months covered, such as "August 2027 – September 2027". */
  label: string;
}

export function buildDayCalendar(
  slots: TimeSlot[],
  locale: string,
): DayCalendar {
  const slotIdByDay = new Map<CalendarDay, string>();
  for (const slot of slots) {
    const day = axisDateToCalendarDay(slot.axisDate);
    if (day) slotIdByDay.set(day, slot.id);
  }
  const months = buildMonthsCovering(
    [...slotIdByDay.keys()],
    SUNDAY_FIRST_WEEKDAYS,
  ).map(({ month, weeks }) => ({
    heading: formatMonth(month, locale),
    weeks,
  }));
  const headings = months.map(({ heading }) => heading);
  return {
    slotIdByDay,
    sections: months,
    label: [...new Set([headings[0], headings[headings.length - 1]])]
      .filter(Boolean)
      .join(" – "),
  };
}

export function slotIdsOfDays(
  { slotIdByDay }: DayCalendar,
  days: CalendarDay[],
): string[] {
  return days.flatMap((day) => slotIdByDay.get(day) ?? []);
}
