import type { MergedTimeRow, TimeSlot } from "@/components/time-grid/types";

/**
 * The part of a merged cell that only moves when server data moves.
 *
 * Kept apart from the selection/drag fields on purpose: these arrays are handed
 * to `TimeSlotCell` as-is, so they must keep their identity across a hover or a
 * drag step or `memo` cannot skip anything.
 */
export interface SlotCellData {
  /** Slot ids covered by this merged cell, in row order. */
  slotIds: string[];
  /** Pre-joined form, so the cell receives a primitive for its data attribute. */
  mergedSlotIdsAttr: string;
}

export interface BuildSlotCellDataInput {
  mergedTimeRows: MergedTimeRow[];
  paginatedDates: string[];
  slotsByDate: Record<string, TimeSlot[]>;
}

const EMPTY_SLOT_IDS: string[] = [];
export const EMPTY_SLOT_CELL_DATA: SlotCellData = {
  slotIds: EMPTY_SLOT_IDS,
  mergedSlotIdsAttr: "",
};

export function getCellKey(rowIndex: number, dateKey: string): string {
  return `${dateKey}|${rowIndex}`;
}

export function buildSlotCellData({
  mergedTimeRows,
  paginatedDates,
  slotsByDate,
}: BuildSlotCellDataInput): Map<string, SlotCellData> {
  const result = new Map<string, SlotCellData>();

  for (const dateKey of paginatedDates) {
    const slotsForDate = slotsByDate[dateKey];

    for (let rowIndex = 0; rowIndex < mergedTimeRows.length; rowIndex++) {
      const slotIds: string[] = [];

      for (const slotIndex of mergedTimeRows[rowIndex].slotIndices) {
        const slot = slotsForDate?.[slotIndex];
        if (!slot) continue;

        slotIds.push(slot.id);
      }

      result.set(getCellKey(rowIndex, dateKey), {
        slotIds: slotIds.length > 0 ? slotIds : EMPTY_SLOT_IDS,
        mergedSlotIdsAttr: slotIds.join(","),
      });
    }
  }

  return result;
}
