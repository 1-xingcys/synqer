import { describe, expect, it } from "@jest/globals";
import { calendarDay, type CalendarDay } from "@/lib/time";
import type { Weekday } from "@/types/event";
import {
  addMonths,
  buildMonthWeeks,
  buildMonthsCovering,
  daysBetween,
  daysOfWeeks,
  focusTarget,
  isWeekGap,
  startOfMonth,
  weekdayOf,
} from "./monthGridModel";

const MONDAY_FIRST: Weekday[] = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];
const SUNDAY_FIRST: Weekday[] = ["SUNDAY", ...MONDAY_FIRST.slice(0, 6)];
const day = (value: string) => calendarDay(value);
const all = () => true;

// 2027-08-01 is a Sunday.
const august = buildMonthWeeks(day("2027-08-01"), SUNDAY_FIRST);

describe("month arithmetic", () => {
  it("reads weekdays off the stored day", () => {
    expect(weekdayOf(day("2027-08-01"))).toBe("SUNDAY");
    expect(weekdayOf(day("2027-08-07"))).toBe("SATURDAY");
  });

  it("moves between months across a year boundary", () => {
    expect(startOfMonth(day("2027-12-31"))).toBe("2027-12-01");
    expect(addMonths(day("2027-12-01"), 1)).toBe("2028-01-01");
    expect(addMonths(day("2028-01-01"), -1)).toBe("2027-12-01");
  });
});

describe("buildMonthWeeks", () => {
  it("aligns the first day to the locale's week start", () => {
    expect(august[0][0]).toBe("2027-08-01");
    const mondayFirst = buildMonthWeeks(day("2027-08-01"), MONDAY_FIRST);
    expect(mondayFirst[0][0]).toBe("2027-07-26");
    expect(mondayFirst[0][6]).toBe("2027-08-01");
  });

  it("fills the first and last week with days of the months around it", () => {
    // 2027-01-01 is a Friday.
    const january = buildMonthWeeks(day("2027-01-01"), SUNDAY_FIRST);
    expect(january).toHaveLength(6);
    expect(january[0].slice(4, 6)).toEqual(["2026-12-31", "2027-01-01"]);
    expect(january[5][6]).toBe("2027-02-06");
  });

  it("never adds a week that lies entirely in the next month", () => {
    const december = buildMonthWeeks(day("2026-12-01"), SUNDAY_FIRST);
    expect(december).toHaveLength(5);
    expect(december[4][6]).toBe("2027-01-02");
    // February 2026 starts on a Sunday and fills exactly four weeks.
    const february = buildMonthWeeks(day("2026-02-01"), SUNDAY_FIRST);
    expect(february).toHaveLength(4);
    expect(february[3][6]).toBe("2026-02-28");
  });
});

// August keeps the weeks of 08-01 and 08-29; September keeps the week of 08-29.
const months = buildMonthsCovering(
  [day("2027-09-01"), day("2027-08-31"), day("2027-08-07"), day("2027-08-06")],
  SUNDAY_FIRST,
);
const sparse = daysOfWeeks(months.flatMap(({ weeks }) => weeks));

describe("buildMonthsCovering", () => {
  it("splits a week that spans two months without repeating a day", () => {
    expect(months.map(({ month }) => month)).toEqual([
      "2027-08-01",
      "2027-09-01",
    ]);
    expect(months[0].weeks[1]).toEqual([
      "2027-08-29",
      "2027-08-30",
      "2027-08-31",
      null,
      null,
      null,
      null,
    ]);
    expect(months[1].weeks).toEqual([
      [
        null,
        null,
        null,
        "2027-09-01",
        "2027-09-02",
        "2027-09-03",
        "2027-09-04",
      ],
    ]);
    expect(new Set(sparse).size).toBe(sparse.length);
  });

  it("marks where weeks were left out", () => {
    expect(isWeekGap(months[0].weeks, 0)).toBe(false);
    expect(isWeekGap(months[0].weeks, 1)).toBe(true);
    expect(isWeekGap(august, 1)).toBe(false);
  });

  it("sees no gap after a first week that starts mid-week", () => {
    // 2027-01-01 is a Friday.
    const [january] = buildMonthsCovering(
      [day("2027-01-01"), day("2027-01-03")],
      SUNDAY_FIRST,
    );
    expect(isWeekGap(january.weeks, 1)).toBe(false);
  });

  it("returns nothing for no days", () => {
    expect(buildMonthsCovering([], SUNDAY_FIRST)).toEqual([]);
  });
});

describe("daysBetween", () => {
  it("follows date order across weeks, in either direction", () => {
    const expected = ["2027-08-06", "2027-08-07", "2027-08-08", "2027-08-09"];
    expect(
      daysBetween(
        daysOfWeeks(august),
        day("2027-08-06"),
        day("2027-08-09"),
        all,
      ),
    ).toEqual(expected);
    expect(
      daysBetween(
        daysOfWeeks(august),
        day("2027-08-09"),
        day("2027-08-06"),
        all,
      ),
    ).toEqual(expected);
  });

  it("crosses from one month into the next", () => {
    const january = buildMonthWeeks(day("2027-01-01"), SUNDAY_FIRST);
    expect(
      daysBetween(
        daysOfWeeks(january),
        day("2027-01-31"),
        day("2027-02-02"),
        all,
      ),
    ).toEqual(["2027-01-31", "2027-02-01", "2027-02-02"]);
  });

  it("skips days that cannot be selected", () => {
    const fromEighth = (value: CalendarDay) => value >= "2027-08-08";
    expect(
      daysBetween(
        daysOfWeeks(august),
        day("2027-08-06"),
        day("2027-08-09"),
        fromEighth,
      ),
    ).toEqual(["2027-08-08", "2027-08-09"]);
  });
});

describe("focusTarget", () => {
  it("moves by day and by week", () => {
    expect(
      focusTarget(daysOfWeeks(august), day("2027-08-07"), "ArrowRight", all),
    ).toBe("2027-08-08");
    expect(
      focusTarget(daysOfWeeks(august), day("2027-08-08"), "ArrowUp", all),
    ).toBe("2027-08-01");
  });

  it("jumps over unselectable days and stops at the edge", () => {
    const notNinth = (value: CalendarDay) => value !== "2027-08-09";
    expect(
      focusTarget(
        daysOfWeeks(august),
        day("2027-08-08"),
        "ArrowRight",
        notNinth,
      ),
    ).toBe("2027-08-10");
    expect(focusTarget(sparse, day("2027-08-04"), "ArrowDown", all)).toBe(
      "2027-09-01",
    );
    expect(
      focusTarget(daysOfWeeks(august), day("2027-08-01"), "ArrowLeft", all),
    ).toBeNull();
    expect(
      focusTarget(daysOfWeeks(august), day("2027-08-01"), "a", all),
    ).toBeNull();
  });
});
