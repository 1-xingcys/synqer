import { describe, expect, it } from "@jest/globals";
import {
  formatGoogleCalendarDate,
  generateGoogleCalendarUrl,
} from "./google-calendar-url";
import { calendarDay, wallClock } from "@/lib/time";

describe("formatGoogleCalendarDate", () => {
  it("resolves a naive wall-clock value to the real UTC instant and appends Z", () => {
    // Naive wall-clock: "09:00" digits stored as UTC, meaning 09:00 in Asia/Tokyo.
    const result = formatGoogleCalendarDate(
      wallClock("2026-07-13T09:00:00.000Z"),
      "Asia/Tokyo",
    );

    // 09:00 Tokyo (UTC+9) === 00:00 UTC on the same day.
    expect(result).toBe("20260713T000000Z");
    // Must NOT be the old naive/no-resolve/no-Z output.
    expect(result).not.toBe("20260713T090000");
  });
});

describe("generateGoogleCalendarUrl", () => {
  it("builds a dates param using resolved, Z-suffixed instants", () => {
    const url = generateGoogleCalendarUrl(
      "Team Sync",
      undefined,
      {
        kind: "ONE_TIME_RANGE",
        startTime: wallClock("2026-07-13T09:00:00.000Z"),
        endTime: wallClock("2026-07-13T10:00:00.000Z"),
        slotIds: [],
      },
      "Asia/Tokyo",
    );

    const parsed = new URL(url);
    expect(parsed.searchParams.get("dates")).toBe(
      "20260713T000000Z/20260713T010000Z",
    );
  });

  // Google treats the end date as exclusive.
  it.each([
    ["2027-08-01", "2027-08-01", "20270801/20270802"],
    ["2027-08-01", "2027-08-03", "20270801/20270804"],
    ["2027-08-30", "2027-08-31", "20270830/20270901"],
  ])("exports whole days %s to %s", (startDate, endDate, expected) => {
    const url = generateGoogleCalendarUrl(
      "Trip",
      undefined,
      {
        kind: "DATE_RANGE",
        startDate: calendarDay(startDate),
        endDate: calendarDay(endDate),
        slotIds: [],
      },
      "America/New_York",
    );

    expect(new URL(url).searchParams.get("dates")).toBe(expected);
  });
});
