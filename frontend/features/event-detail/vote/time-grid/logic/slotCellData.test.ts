import { buildSlotCellData } from "./slotCellData";
import type { MergedTimeRow, TimeSlot } from "@/components/time-grid/types";

const DATE_A = "2026-08-01";
const DATE_B = "2026-08-02";

const mergedTimeRows: MergedTimeRow[] = [
  { startMinute: 540, endMinute: 570, slotIndices: [0, 1], height: 2 },
  { startMinute: 570, endMinute: 600, slotIndices: [2, 3], height: 2 },
];

function slot(dateKey: string, index: number): TimeSlot {
  return {
    id: `${dateKey}#${index}`,
    axisType: "DATE" as TimeSlot["axisType"],
    axisDate: dateKey,
    startMinute: 540 + index * 15,
    endMinute: 540 + index * 15 + 15,
    index,
  };
}

const slotsByDate: Record<string, TimeSlot[]> = {
  [DATE_A]: [0, 1, 2, 3].map((index) => slot(DATE_A, index)),
  [DATE_B]: [0, 1, 2, 3].map((index) => slot(DATE_B, index)),
};

function build() {
  return buildSlotCellData({
    mergedTimeRows,
    paginatedDates: [DATE_A, DATE_B],
    slotsByDate,
  });
}

describe("buildSlotCellData", () => {
  it("collects the slot ids each merged cell covers", () => {
    const cell = build().get(`${DATE_A}|0`)!;

    expect(cell.slotIds).toEqual([`${DATE_A}#0`, `${DATE_A}#1`]);
    expect(cell.mergedSlotIdsAttr).toBe(`${DATE_A}#0,${DATE_A}#1`);
  });

  it("covers every cell of the paginated grid", () => {
    expect(build().size).toBe(mergedTimeRows.length * 2);
  });

  it("tolerates a date whose slots are missing", () => {
    const projection = buildSlotCellData({
      mergedTimeRows,
      paginatedDates: [DATE_A, "2026-08-09"],
      slotsByDate,
    });

    const missing = projection.get("2026-08-09|0")!;
    expect(missing.slotIds).toEqual([]);
    expect(missing.mergedSlotIdsAttr).toBe("");
  });
});
