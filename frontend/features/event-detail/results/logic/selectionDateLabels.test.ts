import { describe, expect, it } from "@jest/globals";
import { calendarDay } from "@/lib/time";
import { selectionDateLabels } from "./selectionDateLabels";

const day = (value: string) => ({
  axisType: "DATE" as const,
  startDay: calendarDay(value),
  endDay: calendarDay(value),
});

describe("selectionDateLabels", () => {
  it("joins neighbouring days and shows their weekdays", () => {
    const days = ["2027-03-05", "2027-03-06", "2027-03-07", "2027-03-09"];
    expect(selectionDateLabels(days.map(day), "en")).toEqual([
      "3/5 (Fri) - 3/7 (Sun)",
      "3/9 (Tue)",
    ]);
    expect(selectionDateLabels(days.map(day), "zh-TW")).toEqual([
      "3/5（五） - 3/7（日）",
      "3/9（二）",
    ]);
  });

  it("names the weekday of a weekly event", () => {
    expect(
      selectionDateLabels([{ axisType: "WEEKDAY", weekday: "MONDAY" }], "en"),
    ).toEqual(["Mon"]);
  });
});
