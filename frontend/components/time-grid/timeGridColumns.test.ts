import { describe, expect, it } from "@jest/globals";
import {
  buildAxisColumns,
  groupSlotsByAxis,
  sortAxisKeys,
} from "./timeGridColumns";
import type { TimeSlot } from "./types";

const recurringSlots: TimeSlot[] = [
  {
    id: "slot-mon",
    axisType: "WEEKDAY",
    axisDate: null,
    axisWeekday: "MONDAY",
    startMinute: 540,
    endMinute: 570,
    index: 0,
  },
  {
    id: "slot-fri",
    axisType: "WEEKDAY",
    axisDate: null,
    axisWeekday: "FRIDAY",
    startMinute: 540,
    endMinute: 570,
    index: 1,
  },
  {
    id: "slot-wed",
    axisType: "WEEKDAY",
    axisDate: null,
    axisWeekday: "WEDNESDAY",
    startMinute: 540,
    endMinute: 570,
    index: 2,
  },
];

describe("time grid columns", () => {
  it("uses weekday as axis key for recurring slots", () => {
    expect(Object.keys(groupSlotsByAxis([recurringSlots[0]]))).toEqual([
      "MONDAY",
    ]);
  });

  it("sorts recurring axis keys in locale weekday order", () => {
    const slotsByAxis = groupSlotsByAxis(recurringSlots);

    expect(
      sortAxisKeys(["FRIDAY", "MONDAY", "WEDNESDAY"], slotsByAxis, "en-GB"),
    ).toEqual(["MONDAY", "WEDNESDAY", "FRIDAY"]);
  });

  it("builds weekday columns", () => {
    const slotsByAxis = groupSlotsByAxis(recurringSlots);
    const columns = buildAxisColumns(["MONDAY", "WEDNESDAY"], slotsByAxis);

    expect(columns).toEqual([
      { key: "MONDAY", axis: { axisType: "WEEKDAY", weekday: "MONDAY" } },
      { key: "WEDNESDAY", axis: { axisType: "WEEKDAY", weekday: "WEDNESDAY" } },
    ]);
  });
});
