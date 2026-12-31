import { describe, expect, it } from "@jest/globals";
import {
  formatDeadlineLabel,
  formatLocalizedRangeLabel,
} from "@/lib/event/event-time";
import { calendarDay, wallClock } from "@/lib/time";

describe("formatDeadlineLabel", () => {
  it("renders the format of each locale", () => {
    const deadline = wallClock("2026-11-05T18:00:00.000Z");

    expect(formatDeadlineLabel(deadline, "zh-TW")).toBe("11/5 18:00");
    expect(formatDeadlineLabel(deadline, "en")).toBe("Nov 5, 18:00");
  });

  it("keeps midnight on its stored day as 00:00", () => {
    const deadline = wallClock("2026-11-05T00:00:00.000Z");

    expect(formatDeadlineLabel(deadline, "zh-TW")).toBe("11/5 00:00");
    expect(formatDeadlineLabel(deadline, "en")).toBe("Nov 5, 00:00");
  });
});

// The cases that used to live here are gone because the types and the API make
// them unrepresentable: AxisSpan brands a date span's days as CalendarDay and
// gives a weekday span no second end, and the formatter no longer accepts a
// time zone to project a naive day into.
describe("timeRangeFormat", () => {
  it("renders a multi-day date range", () => {
    expect(
      formatLocalizedRangeLabel(
        {
          axisType: "DATE",
          startDay: calendarDay("2026-06-13"),
          endDay: calendarDay("2026-06-14"),
          startMinute: 1230,
          endMinute: 1410,
          slotUnit: "TIME",
        },
        "zh-TW",
      ),
    ).toBe("6/13（六） - 6/14（日） 20:30 - 23:30");
  });

  // Candidate days are naive: the label reads the stored digits. Jest runs in
  // the machine's zone rather than UTC, so this fails if the formatters ever
  // stop being pinned.
  it("keeps a date span on its stored day", () => {
    expect(
      formatLocalizedRangeLabel(
        {
          axisType: "DATE",
          startDay: calendarDay("2026-07-30"),
          endDay: calendarDay("2026-07-30"),
          startMinute: 600,
          endMinute: 660,
          slotUnit: "TIME",
        },
        "en-US",
      ),
    ).toBe("7/30 (Thu) 10:00 - 11:00");
  });

  it("renders a weekday span", () => {
    expect(
      formatLocalizedRangeLabel(
        {
          axisType: "WEEKDAY",
          weekday: "MONDAY",
          startMinute: 600,
          endMinute: 720,
          slotUnit: "TIME",
        },
        "en-US",
      ),
    ).toBe("(Mon) 10:00 - 12:00");
  });

  it.each([
    ["zh-TW", "8/1（日） - 8/3（二）"],
    ["en", "8/1 (Sun) - 8/3 (Tue)"],
  ])("omits the time of whole days in %s", (locale, expected) => {
    expect(
      formatLocalizedRangeLabel(
        {
          axisType: "DATE",
          startDay: calendarDay("2027-08-01"),
          endDay: calendarDay("2027-08-03"),
          startMinute: 0,
          endMinute: 1440,
          slotUnit: "DAY",
        },
        locale,
      ),
    ).toBe(expected);
  });
});
