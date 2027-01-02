"use client";

import { useCallback, useMemo } from "react";
import {
  buildSlotCellData,
  EMPTY_SLOT_CELL_DATA,
  getCellKey,
  type BuildSlotCellDataInput,
  type SlotCellData,
} from "../logic/slotCellData";

interface UseSlotCellDataResult {
  getCellData: (rowIndex: number, dateKey: string) => SlotCellData;
}

/**
 * Precomputes each merged cell's slot ids once per data change,
 * mirroring how useGoogleCalendarCells does it for calendar events.
 */
export function useSlotCellData({
  mergedTimeRows,
  dates,
  slotsByDate,
}: BuildSlotCellDataInput): UseSlotCellDataResult {
  const dataByCell = useMemo(
    () =>
      buildSlotCellData({
        mergedTimeRows,
        dates,
        slotsByDate,
      }),
    [mergedTimeRows, dates, slotsByDate],
  );

  const getCellData = useCallback(
    (rowIndex: number, dateKey: string): SlotCellData =>
      dataByCell.get(getCellKey(rowIndex, dateKey)) ?? EMPTY_SLOT_CELL_DATA,
    [dataByCell],
  );

  return { getCellData };
}
