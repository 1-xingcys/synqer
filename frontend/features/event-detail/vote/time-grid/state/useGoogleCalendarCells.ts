"use client";

import { useCallback, useMemo } from "react";
import {
  buildGoogleCalendarCells,
  EMPTY_GOOGLE_CALENDAR_CELL,
  type BuildGoogleCalendarCellsInput,
  type GoogleCalendarCell,
} from "../logic/googleCalendarCells";
import { getCellKey } from "../logic/slotCellData";

interface UseGoogleCalendarCellsResult {
  getGoogleCalendarCell: (
    rowIndex: number,
    dateKey: string,
  ) => GoogleCalendarCell;
}

/** The events of each merged cell, and how many rows each one spans from it. */
export function useGoogleCalendarCells({
  mergedTimeRows,
  paginatedDates,
  slotsByDate,
  googleCalendarEventsBySlot,
}: BuildGoogleCalendarCellsInput): UseGoogleCalendarCellsResult {
  const cells = useMemo(
    () =>
      buildGoogleCalendarCells({
        mergedTimeRows,
        paginatedDates,
        slotsByDate,
        googleCalendarEventsBySlot,
      }),
    [mergedTimeRows, paginatedDates, slotsByDate, googleCalendarEventsBySlot],
  );

  const getGoogleCalendarCell = useCallback(
    (rowIndex: number, dateKey: string): GoogleCalendarCell => {
      return (
        cells.get(getCellKey(rowIndex, dateKey)) || EMPTY_GOOGLE_CALENDAR_CELL
      );
    },
    [cells],
  );

  return { getGoogleCalendarCell };
}
