import {
  formatWeekdayLabel,
  formatWeekdayLabelFromDate,
} from "@/lib/event/event-time";
import {
  calendarDayParts,
  calendarDayToDate,
  type CalendarDay,
} from "@/lib/time";
import type { GridAxisColumn } from "./types";

// Map app locale to an Intl locale string
const getDateLocale = (locale: string): string => {
  const localeMap: Record<string, string> = {
    "zh-TW": "zh-TW",
    en: "en-US",
  };
  return localeMap[locale] || locale;
};

export const formatAxisHeader = (
  column: GridAxisColumn,
  locale: string = "en",
): { weekday: string; day?: number; month?: string } => {
  if (column.axis.axisType === "WEEKDAY") {
    return {
      weekday: formatWeekdayLabel(column.axis.weekday, locale),
    };
  }

  // The day number is a stored digit; only the weekday and month *names* need
  // Intl. Those go through the UTC anchor with the formatter pinned to UTC, so
  // the runner's zone cannot shift the name off the digit shown beside it.
  const dateLocale = getDateLocale(locale);
  const date = calendarDayToDate(column.axis.startDay);

  return {
    weekday: formatWeekdayLabelFromDate(date, dateLocale, "short", "UTC"),
    day: calendarDayParts(column.axis.startDay).day,
    month: new Intl.DateTimeFormat(dateLocale, {
      month: "short",
      timeZone: "UTC",
    }).format(date),
  };
};

export const formatAxisPageRange = (
  startColumn: GridAxisColumn | undefined,
  endColumn: GridAxisColumn | undefined,
  locale: string,
): string => {
  if (!startColumn || !endColumn) return "";

  // A grid is never mixed-kind, and the union now says so: the start column
  // alone decides which formatter both ends go through. Testing both columns
  // was the weaker guard — it silently fell into the date branch on a mismatch.
  if (startColumn.axis.axisType === "WEEKDAY") {
    if (endColumn.axis.axisType !== "WEEKDAY") return "";

    const startLabel = formatWeekdayLabel(startColumn.axis.weekday, locale);
    const endLabel = formatWeekdayLabel(endColumn.axis.weekday, locale);
    return startLabel === endLabel ? startLabel : `${startLabel} ~ ${endLabel}`;
  }

  if (endColumn.axis.axisType !== "DATE") return "";

  const startLabel = formatDatePageValue(startColumn.axis.startDay);
  const endLabel = formatDatePageValue(endColumn.axis.startDay);
  return startLabel === endLabel ? startLabel : `${startLabel} ~ ${endLabel}`;
};

const formatDatePageValue = (day: CalendarDay): string => {
  const parts = calendarDayParts(day);
  return `${parts.year}/${parts.month}/${parts.day}`;
};
