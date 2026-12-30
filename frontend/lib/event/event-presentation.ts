import {
  EventType,
  EventWithCapabilities,
  EventSchedule,
  OneTimeEventSchedule,
} from "@/types/event";
import { formatWeekdayLabel } from "@/lib/event/event-time";
import { calendarDayParts, calendarDayToDate } from "@/lib/time";
import { mergeAxisSpans, type AxisSpan } from "@/lib/event/axisSpan";
import type { CalendarDay } from "@/lib/time";

type EventWithDateRange = EventWithCapabilities & {
  type?: EventType;
  schedule?: EventSchedule;
};

type CandidateEvent = Pick<EventWithDateRange, "type" | "schedule">;

const isChinese = (locale: string) => locale.startsWith("zh");

function toDateRuns(schedule: OneTimeEventSchedule) {
  return mergeAxisSpans(
    schedule.dates.map((day) => ({
      axisType: "DATE",
      startDay: day,
      endDay: day,
    })),
  ).flatMap((run) => (run.axisType === "DATE" ? [run] : []));
}

/** Day count shown after a range that skips days, otherwise empty. */
function sparseSuffix(schedule: OneTimeEventSchedule, locale: string): string {
  if (toDateRuns(schedule).length <= 1) return "";
  const count = schedule.dates.length;
  return isChinese(locale) ? `（共 ${count} 天）` : ` (${count} days)`;
}

function formatDayRange(start: CalendarDay, end: CalendarDay): string {
  const label = (day: CalendarDay) => day.split("-").join("/");
  return start === end ? label(start) : `${label(start)} ~ ${label(end)}`;
}

function formatWeekdays(schedule: EventSchedule | undefined, locale: string) {
  return schedule?.kind === "RECURRING"
    ? schedule.weekdays.map((day) => formatWeekdayLabel(day, locale)).join(", ")
    : "";
}

/** Compact candidate days: the range ends, plus a day count when days are skipped. */
export function formatEventCandidateDaySummary(
  { schedule }: CandidateEvent,
  locale: string,
): string {
  if (schedule?.kind !== "ONE_TIME") return formatWeekdays(schedule, locale);
  return (
    formatDayRange(schedule.startDate, schedule.endDate) +
    sparseSuffix(schedule, locale)
  );
}

/** Every run of candidate days, for the event information page. */
export function formatEventCandidateDayDetail(
  event: CandidateEvent,
  locale: string,
): string {
  const { schedule } = event;
  if (schedule?.kind !== "ONE_TIME" || schedule.dates.length === 0) {
    return formatEventCandidateDaySummary(event, locale);
  }
  return toDateRuns(schedule)
    .map((run) => formatDayRange(run.startDay, run.endDay))
    .join(isChinese(locale) ? "、" : ", ");
}

/**
 * Compact candidate-day label for event list rows: "Jul 30 - Aug 2, 2026", or
 * the weekday list for recurring events.
 */
export function formatEventDateRangeLabel(
  schedule: EventSchedule | undefined,
  locale: string,
): string {
  if (schedule?.kind !== "ONE_TIME") return formatWeekdays(schedule, locale);

  // Calendar days carry no zone, so they are rendered through UTC rather than
  // the viewer's local fields.
  const startDate = calendarDayToDate(schedule.startDate);
  const endDate = calendarDayToDate(schedule.endDate);
  const format = (date: Date, withYear: boolean) =>
    new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
      ...(withYear ? { year: "numeric" as const } : {}),
      timeZone: "UTC",
    }).format(date);

  if (schedule.startDate === schedule.endDate) return format(startDate, true);

  const isSameYear = startDate.getUTCFullYear() === endDate.getUTCFullYear();
  return `${format(startDate, !isSameYear)} - ${format(endDate, true)}${sparseSuffix(schedule, locale)}`;
}

export function formatAxisKeyLabel(span: AxisSpan, locale: string): string {
  if (span.axisType === "WEEKDAY") {
    return formatWeekdayLabel(span.weekday, locale);
  }

  // Month and day are the stored digits, so they are read off the string
  // rather than routed through a Date whose anchor could disagree with the
  // grid header's.
  const { month, day } = calendarDayParts(span.startDay);
  return `${month}/${day}`;
}

export function formatAxisSpansLabel(
  spans: AxisSpan[],
  locale: string,
): string {
  return spans
    .map((span) => {
      const start = formatAxisKeyLabel(span, locale);
      if (span.axisType === "WEEKDAY" || span.startDay === span.endDay) {
        return start;
      }
      const end = formatAxisKeyLabel(
        { ...span, startDay: span.endDay },
        locale,
      );
      return `${start} ~ ${end}`;
    })
    .join(isChinese(locale) ? "、" : ", ");
}
