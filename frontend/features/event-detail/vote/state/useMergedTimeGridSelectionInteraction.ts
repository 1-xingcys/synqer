"use client";

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { MergedTimeRow } from "@/components/time-grid/types";
import type { SlotMatrixDragRect } from "../logic/slotMatrixCellModel";

interface MergedTimeGridPosition {
  rowIndex: number;
  dateIndex: number;
}

interface UseMergedTimeGridSelectionInteractionProps {
  selectedSlots: Set<string>;
  mergedTimeRows: MergedTimeRow[];
  slotsByDate: Record<string, { id: string }[]>;
  paginatedDates: string[];
  /** Called when a drag or click ends, with the slot IDs added and removed. */
  onSelectionCommit: (addSlotIds: string[], removeSlotIds: string[]) => void;
}

interface UseMergedTimeGridSelectionInteractionReturn {
  isDragging: boolean;
  displaySelection: Set<string>;
  /** The rectangle being dragged, or null when no drag is in progress. */
  dragRect: SlotMatrixDragRect | null;

  handleMouseDown: (
    rowIndex: number,
    dateIndex: number,
    e: React.MouseEvent,
  ) => void;
  handleMouseEnter: (rowIndex: number, dateIndex: number) => void;
  handleMouseUp: () => void;
  handleTouchStart: (
    rowIndex: number,
    dateIndex: number,
    e: React.TouchEvent,
  ) => void;
  handleTouchMove: (e: React.TouchEvent) => void;
  handleTouchEnd: () => void;
  handleClick: (rowIndex: number, dateIndex: number) => void;
}

/**
 * The difference between two sets.
 */
function computeDiff(
  base: Set<string>,
  next: Set<string>,
): { addSlotIds: string[]; removeSlotIds: string[] } {
  const addSlotIds: string[] = [];
  const removeSlotIds: string[] = [];

  for (const id of next) {
    if (!base.has(id)) addSlotIds.push(id);
  }
  for (const id of base) {
    if (!next.has(id)) removeSlotIds.push(id);
  }

  return { addSlotIds, removeSlotIds };
}

/**
 * Interaction state for the merged time rows: mouse and touch drags, single
 * cell clicks, the selection preview and the diff each gesture commits.
 */
export function useMergedTimeGridSelectionInteraction({
  selectedSlots,
  mergedTimeRows,
  slotsByDate,
  paginatedDates,
  onSelectionCommit,
}: UseMergedTimeGridSelectionInteractionProps): UseMergedTimeGridSelectionInteractionReturn {
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<MergedTimeGridPosition | null>(
    null,
  );
  const [dragEnd, setDragEnd] = useState<MergedTimeGridPosition | null>(null);
  const [baseSelection, setBaseSelection] = useState<Set<string>>(new Set());

  // Guard against duplicate commits from local + global mouseup handlers.
  const hasCommittedRef = useRef(false);

  // Get all slot IDs for a merged cell
  const getSlotIdsForCell = useCallback(
    (rowIndex: number, dateIndex: number): string[] => {
      const row = mergedTimeRows[rowIndex];
      const dateKey = paginatedDates[dateIndex];
      if (!row || !dateKey) return [];

      return row.slotIndices
        .map((idx) => slotsByDate[dateKey]?.[idx]?.id)
        .filter(Boolean);
    },
    [mergedTimeRows, paginatedDates, slotsByDate],
  );

  // Check if a merged cell is fully selected in a given selection set
  const isCellFullySelected = useCallback(
    (rowIndex: number, dateIndex: number, selection: Set<string>): boolean => {
      const slotIds = getSlotIdsForCell(rowIndex, dateIndex);
      return slotIds.length > 0 && slotIds.every((id) => selection.has(id));
    },
    [getSlotIdsForCell],
  );

  // Get cells in rectangle
  const getCellsInRectangle = useCallback(
    (
      start: MergedTimeGridPosition,
      end: MergedTimeGridPosition,
    ): MergedTimeGridPosition[] => {
      const minRow = Math.min(start.rowIndex, end.rowIndex);
      const maxRow = Math.max(start.rowIndex, end.rowIndex);
      const minDate = Math.min(start.dateIndex, end.dateIndex);
      const maxDate = Math.max(start.dateIndex, end.dateIndex);

      const cells: MergedTimeGridPosition[] = [];
      for (let row = minRow; row <= maxRow; row++) {
        for (let date = minDate; date <= maxDate; date++) {
          cells.push({ rowIndex: row, dateIndex: date });
        }
      }
      return cells;
    },
    [],
  );

  // Calculate preview selection
  const previewSelection = useMemo(() => {
    if (!isDragging || !dragStart || !dragEnd) {
      return selectedSlots;
    }

    const cells = getCellsInRectangle(dragStart, dragEnd);
    const newSelection = new Set(baseSelection);

    cells.forEach((cell) => {
      const slotIds = getSlotIdsForCell(cell.rowIndex, cell.dateIndex);
      const wasFullySelected = isCellFullySelected(
        cell.rowIndex,
        cell.dateIndex,
        baseSelection,
      );

      if (wasFullySelected) {
        // Remove all slots (toggle off)
        slotIds.forEach((id) => newSelection.delete(id));
      } else {
        // Add all slots (toggle on)
        slotIds.forEach((id) => newSelection.add(id));
      }
    });

    return newSelection;
  }, [
    isDragging,
    dragStart,
    dragEnd,
    baseSelection,
    getCellsInRectangle,
    getSlotIdsForCell,
    isCellFullySelected,
    selectedSlots,
  ]);

  const displaySelection = isDragging ? previewSelection : selectedSlots;

  /**
   * The rectangle currently being dragged.
   *
   * Memoised, and null whenever no drag is in progress, so the matrix view
   * model rebuilds only when the rectangle actually moves.
   */
  const dragRect = useMemo<SlotMatrixDragRect | null>(() => {
    if (!isDragging || !dragStart || !dragEnd) return null;

    return {
      minRow: Math.min(dragStart.rowIndex, dragEnd.rowIndex),
      maxRow: Math.max(dragStart.rowIndex, dragEnd.rowIndex),
      minDate: Math.min(dragStart.dateIndex, dragEnd.dateIndex),
      maxDate: Math.max(dragStart.dateIndex, dragEnd.dateIndex),
    };
  }, [isDragging, dragStart, dragEnd]);

  // Commit the selection diff and reset drag state
  const commitAndReset = useCallback(
    (preview: Set<string>, base: Set<string>) => {
      const { addSlotIds, removeSlotIds } = computeDiff(base, preview);
      if (addSlotIds.length > 0 || removeSlotIds.length > 0) {
        onSelectionCommit(addSlotIds, removeSlotIds);
      }
    },
    [onSelectionCommit],
  );

  const commitDragPreview = useCallback(() => {
    if (!isDragging || !dragStart || !dragEnd || hasCommittedRef.current) {
      return;
    }

    // Single click on same cell is handled by onClick.
    const isSameCell =
      dragStart.rowIndex === dragEnd.rowIndex &&
      dragStart.dateIndex === dragEnd.dateIndex;

    if (isSameCell) {
      return;
    }

    commitAndReset(previewSelection, baseSelection);
    hasCommittedRef.current = true;
  }, [
    isDragging,
    dragStart,
    dragEnd,
    previewSelection,
    baseSelection,
    commitAndReset,
  ]);

  // Mouse handlers
  const handleMouseDown = useCallback(
    (rowIndex: number, dateIndex: number, e: React.MouseEvent) => {
      e.preventDefault();
      hasCommittedRef.current = false;
      setIsDragging(true);
      setDragStart({ rowIndex, dateIndex });
      setDragEnd({ rowIndex, dateIndex });
      setBaseSelection(new Set(selectedSlots));
    },
    [selectedSlots],
  );

  // Hover styling is pure CSS; this only has to extend an in-progress drag.
  const handleMouseEnter = useCallback(
    (rowIndex: number, dateIndex: number) => {
      if (isDragging) {
        setDragEnd({ rowIndex, dateIndex });
      }
    },
    [isDragging],
  );

  const handleMouseUp = useCallback(() => {
    commitDragPreview();
    setIsDragging(false);
    setDragStart(null);
    setDragEnd(null);
  }, [commitDragPreview]);

  // Click handler for single cell toggle
  const handleClick = useCallback(
    (rowIndex: number, dateIndex: number) => {
      // A drag across more than one cell has already committed on touchend,
      // but a touch that stayed within the browser's slop threshold still
      // emits a click — and a touch retargets it to the cell the finger
      // started in. Acting on it would toggle that first cell straight back
      // off, which is why a short two-cell drag sometimes lost its origin.
      if (hasCommittedRef.current) {
        hasCommittedRef.current = false;
        return;
      }

      const slotIds = getSlotIdsForCell(rowIndex, dateIndex);
      if (slotIds.length === 0) return;

      const isFullySelected = isCellFullySelected(
        rowIndex,
        dateIndex,
        selectedSlots,
      );

      if (isFullySelected) {
        // Remove these slots
        onSelectionCommit([], slotIds);
      } else {
        // For partial selection, only add missing slots to reach fully selected.
        const missingSlotIds = slotIds.filter((id) => !selectedSlots.has(id));
        onSelectionCommit(missingSlotIds, []);
      }
    },
    [getSlotIdsForCell, isCellFullySelected, selectedSlots, onSelectionCommit],
  );

  // Touch handlers
  const handleTouchStart = useCallback(
    (rowIndex: number, dateIndex: number, e: React.TouchEvent) => {
      e.preventDefault();
      hasCommittedRef.current = false;

      setIsDragging(true);
      setDragStart({ rowIndex, dateIndex });
      setDragEnd({ rowIndex, dateIndex });
      setBaseSelection(new Set(selectedSlots));
    },
    [selectedSlots],
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!isDragging) return;
      e.preventDefault();

      const touch = e.touches[0];
      const element = document.elementFromPoint(touch.clientX, touch.clientY);

      // Get row and date indices from data attributes
      const rowIndexStr = element?.getAttribute("data-row-index");
      const dateIndexStr = element?.getAttribute("data-date-index");

      if (rowIndexStr != null && dateIndexStr != null) {
        const rowIndex = parseInt(rowIndexStr, 10);
        const dateIndex = parseInt(dateIndexStr, 10);
        if (!isNaN(rowIndex) && !isNaN(dateIndex)) {
          setDragEnd({ rowIndex, dateIndex });
        }
      }
    },
    [isDragging],
  );

  const handleTouchEnd = useCallback(() => {
    commitDragPreview();

    setIsDragging(false);
    setDragStart(null);
    setDragEnd(null);
  }, [commitDragPreview]);

  // Global mouse up handler
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      commitDragPreview();
      setIsDragging(false);
      setDragStart(null);
      setDragEnd(null);
    };

    document.addEventListener("mouseup", handleGlobalMouseUp);
    return () => document.removeEventListener("mouseup", handleGlobalMouseUp);
  }, [commitDragPreview]);

  return {
    isDragging,
    displaySelection,
    dragRect,
    handleMouseDown,
    handleMouseEnter,
    handleMouseUp,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleClick,
  };
}
