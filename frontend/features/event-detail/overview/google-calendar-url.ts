import {
  isDateRangeConfirmedSelection,
  isOneTimeConfirmedSelection,
  type DateRangeConfirmedSelection,
  type OneTimeConfirmedSelection,
} from "@/lib/event/event-time";
import {
  addCalendarDays,
  wallClockToInstant,
  type WallClock,
} from "@/lib/time";
import type { ConfirmedSelection } from "@/types/event";

/**
 * Format a confirmed selection's date for a Google Calendar URL.
 *
 * `dateStr` is a NAIVE wall-clock value: a Date whose UTC fields carry the
 * wall-clock digits in `timeZone` (e.g. "2026-07-13T09:00:00Z" means
 * wall-clock 09:00 in `timeZone`, not 09:00 UTC).
 *
 * We resolve that naive value to the real UTC instant via
 * `zonedWallClockToInstant`, then format the instant's UTC fields as
 * `YYYYMMDDTHHMMSS` and append `Z`. Google Calendar interprets a `Z`-suffixed
 * date as UTC, so the created event lands at the correct instant regardless
 * of the viewer's own Google Calendar timezone.
 */
export function formatGoogleCalendarDate(
  dateStr: WallClock,
  timeZone: string,
): string {
  const instant = wallClockToInstant(dateStr, timeZone);

  const year = instant.getUTCFullYear();
  const month = String(instant.getUTCMonth() + 1).padStart(2, "0");
  const day = String(instant.getUTCDate()).padStart(2, "0");
  const hours = String(instant.getUTCHours()).padStart(2, "0");
  const minutes = String(instant.getUTCMinutes()).padStart(2, "0");
  const seconds = String(instant.getUTCSeconds()).padStart(2, "0");
  return `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
}

/** A confirmed selection that has concrete dates to put on a calendar. */
export type CalendarSelection =
  | OneTimeConfirmedSelection
  | DateRangeConfirmedSelection;

export function isCalendarSelection(
  selection: ConfirmedSelection,
): selection is CalendarSelection {
  return (
    isOneTimeConfirmedSelection(selection) ||
    isDateRangeConfirmedSelection(selection)
  );
}

function googleCalendarDates(selection: CalendarSelection, timeZone: string) {
  if (selection.kind === "DATE_RANGE") {
    // Google's end date is exclusive, and whole days have no time zone.
    return [selection.startDate, addCalendarDays(selection.endDate, 1)]
      .map((day) => day.replaceAll("-", ""))
      .join("/");
  }

  return [selection.startTime, selection.endTime]
    .map((time) => formatGoogleCalendarDate(time, timeZone))
    .join("/");
}

/**
 * Generate Google Calendar URL for adding an event
 */
export function generateGoogleCalendarUrl(
  title: string,
  description: string | undefined,
  selection: CalendarSelection,
  timeZone: string,
): string {
  const baseUrl = "https://calendar.google.com/calendar/render";
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: googleCalendarDates(selection, timeZone),
  });

  if (description) {
    params.set("details", description);
  }

  return `${baseUrl}?${params.toString()}`;
}
