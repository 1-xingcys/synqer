import type { ConfirmedSelection } from "@/types/event";
// Intra-module import stays relative: see lib/time/calendarDay.ts.
import {
  formatDaySpanLabel,
  formatLocalizedDateTimeRangeLabel,
  formatLocalizedRangeLabel,
} from "./rangeLabel";

/**
 * Narrow a confirmed selection to the one-time shape used by one-off events.
 *
 * The times are read off `ConfirmedSelection` rather than restated as `string`
 * so they stay WallClock: writing `string` here would have been dead text the
 * intersection discards, but it read as though these were unbranded.
 */
export type OneTimeConfirmedSelection = ConfirmedSelection & {
  kind: "ONE_TIME_RANGE";
  startTime: NonNullable<ConfirmedSelection["startTime"]>;
  endTime: NonNullable<ConfirmedSelection["endTime"]>;
};

/** Narrow a confirmed selection to the whole days of an all-day event. */
export type DateRangeConfirmedSelection = ConfirmedSelection & {
  kind: "DATE_RANGE";
  startDate: NonNullable<ConfirmedSelection["startDate"]>;
  endDate: NonNullable<ConfirmedSelection["endDate"]>;
};

// Narrow a confirmed selection to the weekday-based shape used by recurring events.
type WeekdayConfirmedSelection = ConfirmedSelection & {
  kind: "WEEKDAY_RANGE";
  weekday: NonNullable<ConfirmedSelection["weekday"]>;
  startMinute: number;
  endMinute: number;
};

export function isOneTimeConfirmedSelection(
  selection: ConfirmedSelection,
): selection is OneTimeConfirmedSelection {
  return (
    selection.kind === "ONE_TIME_RANGE" &&
    selection.startTime !== undefined &&
    selection.endTime !== undefined
  );
}

export function isDateRangeConfirmedSelection(
  selection: ConfirmedSelection,
): selection is DateRangeConfirmedSelection {
  return (
    selection.kind === "DATE_RANGE" &&
    selection.startDate !== undefined &&
    selection.endDate !== undefined
  );
}

function isWeekdayConfirmedSelection(
  selection: ConfirmedSelection,
): selection is WeekdayConfirmedSelection {
  return (
    selection.kind === "WEEKDAY_RANGE" &&
    selection.weekday !== undefined &&
    selection.startMinute !== undefined &&
    selection.endMinute !== undefined
  );
}

/**
 * A confirmed selection as the product's display label, or null when it carries
 * none of the kinds' fields — a shape only malformed data reaches.
 */
export function formatConfirmedSelection(
  selection: ConfirmedSelection,
  locale: string,
): string | null {
  if (isOneTimeConfirmedSelection(selection)) {
    return formatLocalizedDateTimeRangeLabel(
      { startTime: selection.startTime, endTime: selection.endTime },
      locale,
    );
  }

  if (isDateRangeConfirmedSelection(selection)) {
    return formatDaySpanLabel(selection.startDate, selection.endDate, locale);
  }

  if (isWeekdayConfirmedSelection(selection)) {
    return formatLocalizedRangeLabel(
      {
        axisType: "WEEKDAY",
        weekday: selection.weekday,
        startMinute: selection.startMinute,
        endMinute: selection.endMinute,
        slotUnit: "TIME",
      },
      locale,
    );
  }

  return null;
}
