import { describe, expect, it } from "@jest/globals";
import { buildSelectionRange } from "./useResultsRangeSelection";
import { calendarDay } from "@/lib/time";

const columns = ["2026-07-30", "2026-07-31"].map((value) => {
  const day = calendarDay(value);
  return {
    key: value,
    axis: { axisType: "DATE" as const, startDay: day, endDay: day },
  };
});
const rows = [
  { startMinute: 600, endMinute: 630, slotIndices: [0, 1], height: 2 },
  { startMinute: 630, endMinute: 660, slotIndices: [2, 3], height: 2 },
  { startMinute: 660, endMinute: 690, slotIndices: [4, 5], height: 2 },
];

describe("buildSelectionRange", () => {
  it("covers the picked rows of one day", () => {
    expect(
      buildSelectionRange(columns, rows, {
        dateIndex: 1,
        minRow: 1,
        maxRow: 2,
      }),
    ).toEqual({
      column: columns[1],
      slotIndices: [2, 3, 4, 5],
      startMinute: 630,
      endMinute: 690,
    });
  });

  it("selects one day of a weekly event", () => {
    const monday = {
      key: "MONDAY",
      axis: { axisType: "WEEKDAY" as const, weekday: "MONDAY" as const },
    };
    const range = buildSelectionRange([monday], rows, {
      dateIndex: 0,
      minRow: 0,
      maxRow: 0,
    });
    expect(range?.column).toBe(monday);
  });

  it("returns null when there is nothing to select", () => {
    const bounds = { dateIndex: 0, minRow: 0, maxRow: 0 };
    expect(buildSelectionRange([], rows, bounds)).toBeNull();
    expect(buildSelectionRange(columns, [], bounds)).toBeNull();
  });
});
