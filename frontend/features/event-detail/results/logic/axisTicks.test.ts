import { describe, expect, it } from "@jest/globals";
import type { TimeSlot } from "@/components/time-grid/types";
import { buildAxisTicks } from "./axisTicks";

const quarter = (index: number): TimeSlot => ({
  id: String(index),
  axisType: "DATE",
  axisDate: "2027-01-07",
  startMinute: 840 + index * 15,
  endMinute: 855 + index * 15,
  index,
});
const day = (date: string): TimeSlot => ({
  ...quarter(0),
  id: date,
  axisDate: date,
});
const stretch = (start: number, length: number, isBest = false) => ({
  start,
  length,
  isBest,
  count: 1,
});

describe("buildAxisTicks", () => {
  it("labels the ends and where the people change", () => {
    const ticks = buildAxisTicks({
      runs: [[...Array(8).keys()].map(quarter)],
      countsByRun: [[stretch(0, 2), stretch(2, 4, true), stretch(6, 2)]],
      slotUnit: "TIME",
      locale: "en",
    });
    expect(ticks).toEqual([
      [
        { position: 0, label: "14:00" },
        { position: 2, label: "14:30" },
        { position: 6, label: "15:30" },
        { position: 8, label: "16:00" },
      ],
    ]);
  });

  it("drops labels that would overlap, keeping the best stretch", () => {
    const [ticks] = buildAxisTicks({
      runs: [[...Array(20).keys()].map(quarter)],
      countsByRun: [[stretch(0, 9), stretch(9, 1), stretch(10, 10, true)]],
      slotUnit: "TIME",
      locale: "en",
    });
    expect(ticks.map(({ position }) => position)).toEqual([0, 10, 20]);
  });

  it("labels days in the middle, run by run", () => {
    const runs = [["2027-03-05", "2027-03-06"], ["2027-03-09"]].map((dates) =>
      dates.map(day),
    );
    expect(
      buildAxisTicks({
        runs,
        countsByRun: [[stretch(0, 2)], [stretch(0, 1)]],
        slotUnit: "DAY",
        locale: "en",
      }),
    ).toEqual([
      [
        { position: 0.5, label: "3/5" },
        { position: 1.5, label: "3/6" },
      ],
      [{ position: 0.5, label: "3/9" }],
    ]);
  });

  it("leaves out days when there are too many to label", () => {
    const dates = [...Array(20).keys()].map((index) =>
      day(`2027-03-${String(index + 1).padStart(2, "0")}`),
    );
    const [ticks] = buildAxisTicks({
      runs: [dates],
      countsByRun: [[stretch(0, 20)]],
      slotUnit: "DAY",
      locale: "en",
    });
    expect(ticks[0].label).toBe("3/1");
    expect(ticks[ticks.length - 1].label).toBe("3/20");
    expect(ticks.length).toBeLessThan(9);
  });
});
