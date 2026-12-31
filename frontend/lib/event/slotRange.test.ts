import { describe, expect, it } from "@jest/globals";
import { calendarDay } from "@/lib/time";
import { extendSlotRange, type SlotRange } from "./slotRange";

const slot = (
  value: string,
  startMinute: number,
  endMinute: number,
): SlotRange => {
  const day = calendarDay(value);
  return {
    axis: { axisType: "DATE", startDay: day, endDay: day },
    startMinute,
    endMinute,
  };
};

describe("extendSlotRange", () => {
  it("joins touching times on the same day", () => {
    expect(
      extendSlotRange(
        slot("2027-08-01", 540, 555),
        slot("2027-08-01", 555, 570),
        "TIME",
      ),
    ).toEqual(slot("2027-08-01", 540, 570));
  });

  // 8/1 09-10 and 8/2 10-11 used to read as "8/1 - 8/2 09:00 - 11:00".
  it("keeps times on different days apart", () => {
    expect(
      extendSlotRange(
        slot("2027-08-01", 540, 600),
        slot("2027-08-02", 600, 660),
        "TIME",
      ),
    ).toBeNull();
  });

  it("joins adjacent whole days across a month", () => {
    expect(
      extendSlotRange(
        slot("2027-07-31", 0, 1440),
        slot("2027-08-01", 0, 1440),
        "DAY",
      ),
    ).toEqual({
      axis: {
        axisType: "DATE",
        startDay: "2027-07-31",
        endDay: "2027-08-01",
      },
      startMinute: 0,
      endMinute: 1440,
    });
  });

  it("splits whole days at a gap", () => {
    expect(
      extendSlotRange(
        slot("2027-08-01", 0, 1440),
        slot("2027-08-03", 0, 1440),
        "DAY",
      ),
    ).toBeNull();
  });
});
