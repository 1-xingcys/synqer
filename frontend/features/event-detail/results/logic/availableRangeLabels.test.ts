import { describe, expect, it } from "@jest/globals";
import type { TimeSlot } from "@/components/time-grid/types";
import { availableRangeLabels } from "./availableRangeLabels";

const slot = (
  axisDate: string,
  startMinute = 0,
  endMinute = 1440,
): TimeSlot => ({
  id: `${axisDate}-${startMinute}`,
  axisType: "DATE",
  axisDate,
  startMinute,
  endMinute,
  index: 0,
});

describe("availableRangeLabels", () => {
  it("lists the times someone can make", () => {
    expect(
      availableRangeLabels({
        runs: [[600, 615, 630, 645].map((m) => slot("2027-03-05", m, m + 15))],
        stretchesByRun: [
          [
            { start: 0, length: 1, isAvailable: true },
            { start: 1, length: 1, isAvailable: false },
            { start: 2, length: 2, isAvailable: true },
          ],
        ],
        slotUnit: "TIME",
        locale: "en",
      }),
    ).toEqual(["10:00 - 10:15", "10:30 - 11:00"]);
  });

  it("lists days for an all-day event", () => {
    expect(
      availableRangeLabels({
        runs: [[slot("2027-03-05"), slot("2027-03-06")], [slot("2027-03-09")]],
        stretchesByRun: [
          [{ start: 0, length: 2, isAvailable: true }],
          [{ start: 0, length: 1, isAvailable: true }],
        ],
        slotUnit: "DAY",
        locale: "en",
      }),
    ).toEqual(["3/5 (Fri) - 3/6 (Sat)", "3/9 (Tue)"]);
  });
});
