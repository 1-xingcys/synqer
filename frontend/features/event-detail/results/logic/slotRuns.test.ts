import { describe, expect, it } from "@jest/globals";
import type { TimeSlot } from "@/components/time-grid/types";
import { splitIntoRuns } from "./slotRuns";

describe("splitIntoRuns", () => {
  const slot = (day: string, startMinute = 0, endMinute = 1440): TimeSlot => ({
    id: `${day}-${startMinute}`,
    axisType: "DATE",
    axisDate: day,
    startMinute,
    endMinute,
    index: 0,
  });
  const lengths = (slots: TimeSlot[], unit: "DAY" | "TIME") =>
    splitIntoRuns(slots, unit).map((run) => run.length);

  it("breaks all-day selections at days that are not candidates", () => {
    const days = ["2027-02-27", "2027-02-28", "2027-03-01", "2027-03-03"];
    expect(
      lengths(
        days.map((day) => slot(day)),
        "DAY",
      ),
    ).toEqual([3, 1]);
  });

  it("breaks times that do not follow each other", () => {
    const at = (start: number) => slot("2027-02-27", start, start + 15);
    expect(lengths([at(600), at(615), at(645)], "TIME")).toEqual([2, 1]);
  });
});
