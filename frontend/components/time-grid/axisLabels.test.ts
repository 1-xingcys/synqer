import { describe, expect, it } from "@jest/globals";
import { calendarDay } from "@/lib/time";
import { formatAxisHeader, formatAxisPageRange } from "./axisLabels";
import type { GridAxisColumn } from "./types";

describe("axis labels", () => {
  it("formats weekday columns", () => {
    const columns: GridAxisColumn[] = [
      { key: "MONDAY", axis: { axisType: "WEEKDAY", weekday: "MONDAY" } },
      { key: "WEDNESDAY", axis: { axisType: "WEEKDAY", weekday: "WEDNESDAY" } },
    ];

    expect(formatAxisHeader(columns[0], "en-US")).toEqual({ weekday: "Mon" });
    expect(formatAxisPageRange(columns[0], columns[1], "en-US")).toBe(
      "Mon ~ Wed",
    );
  });

  it("formats date columns as stable calendar days", () => {
    const dateColumn = {
      key: "2026-06-13",
      axis: {
        axisType: "DATE" as const,
        startDay: calendarDay("2026-06-13"),
        endDay: calendarDay("2026-06-13"),
      },
    };

    expect(formatAxisHeader(dateColumn, "en-US")).toEqual({
      weekday: "Sat",
      day: 13,
      month: "Jun",
    });
    expect(formatAxisPageRange(dateColumn, dateColumn, "en-US")).toBe(
      "2026/6/13",
    );
  });
});
