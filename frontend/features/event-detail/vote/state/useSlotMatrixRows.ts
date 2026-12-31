"use client";

import { useMemo } from "react";
import type { SlotMatrixRow } from "../logic/slotMatrixRows";
import {
  buildSlotMatrixRows,
  type BuildSlotMatrixRowsInput,
} from "../logic/slotMatrixRows";

/**
 * Memoises the slot matrix view model. All of the logic lives in
 * buildSlotMatrixRows so it can be tested without rendering.
 */
export function useSlotMatrixRows({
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
  return useMemo(
    () =>
      buildSlotMatrixRows({
        mergedTimeRows,
        paginatedDates,
        slotsByDate,
        displaySelection,
        committedDisplaySelection,
        hasStagedVoteDraft,
        dragRect,
        getCellData,
        getGoogleCalendarCell,
      }),
    [
      mergedTimeRows,
      paginatedDates,
      slotsByDate,
      displaySelection,
      committedDisplaySelection,
      hasStagedVoteDraft,
      dragRect,
      getCellData,
      getGoogleCalendarCell,
    ],
  );
}
