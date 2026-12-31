import { describe, expect, it } from "@jest/globals";
import { calendarDay } from "@/lib/time";
import { buildDayCalendar, slotIdsOfDays } from "./dayCalendar";
import type { TimeSlot } from "@/components/time-grid/types";

const slot = (date: string, index: number): TimeSlot => ({
  id: `slot-${date}`,
  axisType: "DATE",
  axisDate: `${date}T00:00:00.000Z`,
  startMinute: 0,
  endMinute: 1440,
  index,
});

// 2027-08-01 is a Sunday. No candidate day falls in the week of 08-08.
const calendar = buildDayCalendar(
  ["2027-08-31", "2027-08-07", "2027-08-06", "2027-09-02"].map(slot),
  "en",
);

describe("buildDayCalendar", () => {
  it("is labelled with the months it covers", () => {
    expect(calendar.label).toBe("August 2027 – September 2027");
    expect(buildDayCalendar([slot("2027-08-07", 0)], "en").label).toBe(
      "August 2027",
    );
  });

  it("groups the weeks that hold a candidate day under their month", () => {
    expect(
      calendar.sections.map(({ heading, weeks }) => [heading, weeks.length]),
    ).toEqual([
      ["August 2027", 2],
      ["September 2027", 1],
    ]);
  });

  it("maps days to slots and ignores days without one", () => {
    expect(
      slotIdsOfDays(calendar, [
        calendarDay("2027-08-06"),
        calendarDay("2027-08-08"),
        calendarDay("2027-09-02"),
      ]),
    ).toEqual(["slot-2027-08-06", "slot-2027-09-02"]);
  });

  it("handles an event without slots", () => {
    const empty = buildDayCalendar([], "en");
    expect(empty.sections).toEqual([]);
    expect(empty.label).toBe("");
  });
});
