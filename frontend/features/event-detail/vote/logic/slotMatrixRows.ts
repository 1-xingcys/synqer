import type { GoogleCalendarEvent } from "@/types/googleCalendar";
import type { MergedTimeRow, TimeSlot } from "@/components/time-grid/types";
import { axisSpanOfSlot, isAxisGap } from "@/lib/event/axisSpan";
import type { GoogleCalendarCell } from "./googleCalendarCells";
import type { SlotCellData } from "./slotCellData";

/**
 * Everything `TimeSlotCell` renders from, and nothing else.
 *
 * Every field is either a primitive or a reference that only changes when the
 * underlying data changes — never on hover or on a drag step. That is what lets
 * `memo` skip the cells a drag did not touch; see buildSlotMatrixRows.
 */
export interface SlotMatrixCell {
  key: string;
  slot: TimeSlot;
  rowIndex: number;
  dateIndex: number;
  /** Days are missing before this column. Read by SlotMatrix, not by the cell. */
  gapBefore: boolean;
  /** Comma-joined slot ids, pre-joined so the cell receives a primitive. */
  mergedSlotIdsAttr: string;
  isSelected: boolean;
  isPartiallySelected: boolean;
  selectionTone: "none" | "committed" | "staged";
  /** True only while a drag is in progress and this cell is inside the rectangle. */
  inRectangle: boolean;
  rectEdgeTop: boolean;
  rectEdgeBottom: boolean;
  rectEdgeLeft: boolean;
  rectEdgeRight: boolean;
  voters: string[];
  googleCalendarEvents: GoogleCalendarEvent[];
  eventSpanById: Map<string, number>;
}

export interface SlotMatrixRow {
  rowIndex: number;
  cells: SlotMatrixCell[];
}

export interface SlotMatrixDragRect {
  minRow: number;
  maxRow: number;
  minDate: number;
  maxDate: number;
}

export interface BuildSlotMatrixRowsInput {
  mergedTimeRows: MergedTimeRow[];
  paginatedDates: string[];
  slotsByDate: Record<string, TimeSlot[]>;
  displaySelection: Set<string>;
  committedDisplaySelection: Set<string>;
  hasStagedVoteDraft: boolean;
  /** Null unless a drag is in progress; carries the rectangle while one is. */
  dragRect: SlotMatrixDragRect | null;
  getCellData: (rowIndex: number, dateKey: string) => SlotCellData;
  getGoogleCalendarCell: (
    rowIndex: number,
    dateKey: string,
  ) => GoogleCalendarCell;
}

/**
 * Builds the per-cell render inputs for the slot matrix.
 *
 * The point of this function being pure and cell-local: a drag step changes
 * `dragRect` and `displaySelection`, and only the cells whose own fields differ
 * come out different. Cells outside the rectangle keep every field — including
 * the `voters` and calendar references, which come from lookups keyed on
 * data alone — so `memo` on TimeSlotCell skips them.
 */
export function buildSlotMatrixRows({
  mergedTimeRows,
  paginatedDates,
  slotsByDate,
  displaySelection,
  committedDisplaySelection,
  hasStagedVoteDraft,
  dragRect,
  getCellData,
  getGoogleCalendarCell,
}: BuildSlotMatrixRowsInput): SlotMatrixRow[] {
  const rows: SlotMatrixRow[] = [];

  const axes = paginatedDates.map((dateKey) => {
    const slot = slotsByDate[dateKey]?.[0];
    return slot ? axisSpanOfSlot(slot) : null;
  });
  const gapBefore = axes.map((axis, index) => {
    const previous = axes[index - 1];
    return Boolean(axis && previous && isAxisGap(previous, axis));
  });

  for (let rowIndex = 0; rowIndex < mergedTimeRows.length; rowIndex++) {
    const row = mergedTimeRows[rowIndex];
    const cells: SlotMatrixCell[] = [];

    for (let dateIndex = 0; dateIndex < paginatedDates.length; dateIndex++) {
      const dateKey = paginatedDates[dateIndex];
      const firstSlot = slotsByDate[dateKey]?.[row.slotIndices[0]];
      if (!firstSlot) continue;

      const { slotIds, mergedSlotIdsAttr, voters } = getCellData(
        rowIndex,
        dateKey,
      );

      let selectedCount = 0;
      let differsFromCommitted = false;
      for (const slotId of slotIds) {
        const isSlotSelected = displaySelection.has(slotId);
        if (isSlotSelected) selectedCount++;
        if (isSlotSelected !== committedDisplaySelection.has(slotId)) {
          differsFromCommitted = true;
        }
      }

      const isSelected =
        slotIds.length > 0 && selectedCount === row.slotIndices.length;
      const isPartiallySelected =
        selectedCount > 0 && selectedCount < row.slotIndices.length;

      const selectionTone: SlotMatrixCell["selectionTone"] = isSelected
        ? hasStagedVoteDraft && differsFromCommitted
          ? "staged"
          : "committed"
        : "none";

      let inRectangle = false;
      let rectEdgeTop = false;
      let rectEdgeBottom = false;
      let rectEdgeLeft = false;
      let rectEdgeRight = false;

      if (
        dragRect !== null &&
        rowIndex >= dragRect.minRow &&
        rowIndex <= dragRect.maxRow &&
        dateIndex >= dragRect.minDate &&
        dateIndex <= dragRect.maxDate
      ) {
        inRectangle = true;
        rectEdgeTop = rowIndex === dragRect.minRow;
        rectEdgeBottom = rowIndex === dragRect.maxRow;
        rectEdgeLeft = dateIndex === dragRect.minDate || gapBefore[dateIndex];
        rectEdgeRight =
          dateIndex === dragRect.maxDate || Boolean(gapBefore[dateIndex + 1]);
      }

      const googleCalendarCell = getGoogleCalendarCell(rowIndex, dateKey);

      cells.push({
        key: `${dateKey}-${rowIndex}`,
        slot: firstSlot,
        rowIndex,
        dateIndex,
        gapBefore: gapBefore[dateIndex],
        mergedSlotIdsAttr,
        isSelected,
        isPartiallySelected,
        selectionTone,
        inRectangle,
        rectEdgeTop,
        rectEdgeBottom,
        rectEdgeLeft,
        rectEdgeRight,
        voters,
        googleCalendarEvents: googleCalendarCell.events,
        eventSpanById: googleCalendarCell.eventSpanById,
      });
    }

    rows.push({ rowIndex, cells });
  }

  return rows;
}
