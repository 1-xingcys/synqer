"use client";

import { useMemo } from "react";
import type { GridAxisColumn } from "@/components/time-grid/types";
import type {
  BuildSlotMatrixRowsInput,
  SlotMatrixCell,
} from "../logic/slotMatrixRows";
import { useSlotCellData } from "./useSlotCellData";
import { useSlotMatrixRows } from "./useSlotMatrixRows";

interface UsePagePeekProps
  extends Omit<BuildSlotMatrixRowsInput, "dates" | "dragRect" | "getCellData"> {
  columns: GridAxisColumn[];
  currentPage: number;
  datesPerPage: number;
}

interface UsePagePeekResult {
  /** The first column of the next page, if there is one. */
  peekColumn: GridAxisColumn | undefined;
  peekCells: SlotMatrixCell[];
}

/** What shows of the next page beside the current one. */
export function usePagePeek({
  columns,
  currentPage,
  datesPerPage,
  mergedTimeRows,
  slotsByDate,
  displaySelection,
  committedDisplaySelection,
  getGoogleCalendarCell,
}: UsePagePeekProps): UsePagePeekResult {
  const peekColumn = columns[(currentPage + 1) * datesPerPage];
  const dates = useMemo(
    () => (peekColumn ? [peekColumn.key] : []),
    [peekColumn],
  );

  const { getCellData } = useSlotCellData({
    mergedTimeRows,
    dates,
    slotsByDate,
  });
  const rows = useSlotMatrixRows({
    mergedTimeRows,
    dates,
    slotsByDate,
    displaySelection,
    committedDisplaySelection,
    dragRect: null,
    getCellData,
    getGoogleCalendarCell,
  });
  const peekCells = useMemo(() => rows.flatMap(({ cells }) => cells), [rows]);

  return { peekColumn, peekCells };
}
