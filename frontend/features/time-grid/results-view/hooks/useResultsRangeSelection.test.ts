import { describe, expect, it } from "@jest/globals";
import { buildSelectionRange } from "./useResultsRangeSelection";
import { calendarDay } from "@/lib/time";

const columns = [
  {
    key: "2026-07-30",
    axis: {
      axisType: "DATE" as const,
      startDay: calendarDay("2026-07-30"),
      endDay: calendarDay("2026-07-30"),
    },
  },
  {
    key: "2026-07-31",
    axis: {
      axisType: "DATE" as const,
      startDay: calendarDay("2026-07-31"),
      endDay: calendarDay("2026-07-31"),
    },
  },
];

const rows = [
  { startMinute: 600, endMinute: 630, slotIndices: [0], height: 1 },
];

const dateColumn = (value: string) => {
  const day = calendarDay(value);
  return {
    key: value,
    axis: { axisType: "DATE" as const, startDay: day, endDay: day },
  };
};
const wholeRow = (maxDate: number) => ({
  minDate: 0,
  maxDate,
  minRow: 0,
  maxRow: 0,
});

describe("buildSelectionRange", () => {
  it("spans the selected columns", () => {
    const range = buildSelectionRange(columns, rows, {
      minDate: 0,
      maxDate: 1,
      minRow: 0,
      maxRow: 0,
    });

    expect(range?.axes).toEqual([
      { axisType: "DATE", startDay: "2026-07-30", endDay: "2026-07-31" },
    ]);
  });

  it("returns null when the selection covers no cells", () => {
    expect(
      buildSelectionRange([], rows, {
        minDate: 0,
        maxDate: 0,
        minRow: 0,
        maxRow: 0,
      }),
    ).toBeNull();
  });

  it("splits a selection at every gap and keeps all of its cells", () => {
    const sparse = ["2027-08-01", "2027-08-02", "2027-08-07", "2027-08-14"].map(
      dateColumn,
    );
    const range = buildSelectionRange(sparse, rows, wholeRow(3));

    expect(range?.axes).toEqual([
      { axisType: "DATE", startDay: "2027-08-01", endDay: "2027-08-02" },
      { axisType: "DATE", startDay: "2027-08-07", endDay: "2027-08-07" },
      { axisType: "DATE", startDay: "2027-08-14", endDay: "2027-08-14" },
    ]);
    expect(range?.cells).toHaveLength(4);
  });

  it("still rejects a selection across weekdays", () => {
    const weekdays = (["MONDAY", "TUESDAY"] as const).map((weekday) => ({
      key: weekday,
      axis: { axisType: "WEEKDAY" as const, weekday },
    }));
    expect(buildSelectionRange(weekdays, rows, wholeRow(1))).toBeNull();
  });
});
