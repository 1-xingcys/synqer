"use client";

import {
  useCallback,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
  type TouchEvent as ReactTouchEvent,
} from "react";
import type {
  GridAxisColumn,
  MergedTimeRow,
} from "@/components/time-grid/types";

/** Rows of a single column: days are judged one at a time. */
interface DragBounds {
  dateIndex: number;
  minRow: number;
  maxRow: number;
}

export interface SelectionRange {
  column: GridAxisColumn;
  slotIndices: number[];
  startMinute: number;
  endMinute: number;
}

/** Null when the selection covers no cells. */
export function buildSelectionRange(
  columns: GridAxisColumn[],
  mergedTimeRows: MergedTimeRow[],
  { dateIndex, minRow, maxRow }: DragBounds,
): SelectionRange | null {
  const column = columns[dateIndex];
  const rows = mergedTimeRows.slice(minRow, maxRow + 1);
  if (!column || rows.length === 0) return null;

  return {
    column,
    slotIndices: rows.flatMap((row) => row.slotIndices),
    startMinute: rows[0].startMinute,
    endMinute: rows[rows.length - 1].endMinute,
  };
}

interface UseResultsRangeSelectionParams {
  gridRef: RefObject<HTMLDivElement | null>;
  mergedTimeRows: MergedTimeRow[];
  paginatedColumns: GridAxisColumn[];
  onRangeSelect: (range: SelectionRange) => void;
}

interface UseResultsRangeSelectionResult {
  isDragging: boolean;
  dragBounds: DragBounds | null;
  isInDrag: (rowIndex: number, dateIndex: number) => boolean;
  handleCellClick: (rowIndex: number, dateIndex: number) => void;
  handleTouchStart: (
    rowIndex: number,
    dateIndex: number,
    e: ReactTouchEvent,
  ) => void;
  handleTouchMove: (e: ReactTouchEvent) => void;
  handleTouchEnd: () => void;
  handleMouseDown: (
    rowIndex: number,
    dateIndex: number,
    e: ReactMouseEvent,
  ) => void;
  handleMouseMove: (e: ReactMouseEvent) => void;
  handleMouseUp: () => void;
}

export function useResultsRangeSelection({
  gridRef,
  mergedTimeRows,
  paginatedColumns,
  onRangeSelect,
}: UseResultsRangeSelectionParams): UseResultsRangeSelectionResult {
  const [isDragging, setIsDragging] = useState(false);
  const [dragBounds, setDragBounds] = useState<DragBounds | null>(null);
  // The row the drag began on, which stays one end of the selection.
  const startRowRef = useRef(0);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const hasDraggedRef = useRef(false);

  const startDrag = useCallback(
    (rowIndex: number, dateIndex: number, x: number, y: number) => {
      dragOriginRef.current = { x, y };
      hasDraggedRef.current = false;
      startRowRef.current = rowIndex;
      setDragBounds({ dateIndex, minRow: rowIndex, maxRow: rowIndex });
    },
    [],
  );

  const moveDrag = useCallback(
    (x: number, y: number, threshold: number) => {
      const start = dragOriginRef.current;
      if (!dragBounds || !start) return;
      const hasMoved =
        Math.abs(x - start.x) > threshold || Math.abs(y - start.y) > threshold;
      if (!hasMoved) return;

      if (!isDragging) {
        setIsDragging(true);
        hasDraggedRef.current = true;
      }
      // Only the height counts, so drifting over another day changes nothing.
      const { dateIndex } = dragBounds;
      const row = findRowAt(gridRef.current, dateIndex, y);
      if (row === null) return;
      setDragBounds({
        dateIndex,
        minRow: Math.min(startRowRef.current, row),
        maxRow: Math.max(startRowRef.current, row),
      });
    },
    [dragBounds, isDragging, gridRef],
  );

  const selectRows = useCallback(
    (bounds: DragBounds) => {
      const range = buildSelectionRange(
        paginatedColumns,
        mergedTimeRows,
        bounds,
      );
      if (range) onRangeSelect(range);
    },
    [paginatedColumns, mergedTimeRows, onRangeSelect],
  );

  const endDrag = useCallback(() => {
    if (isDragging && dragBounds) selectRows(dragBounds);
    setIsDragging(false);
    setDragBounds(null);
    dragOriginRef.current = null;
  }, [isDragging, dragBounds, selectRows]);

  const handleCellClick = useCallback(
    (rowIndex: number, dateIndex: number) => {
      if (hasDraggedRef.current) {
        hasDraggedRef.current = false;
        return;
      }
      selectRows({ dateIndex, minRow: rowIndex, maxRow: rowIndex });
    },
    [selectRows],
  );

  const handleTouchStart = useCallback(
    (rowIndex: number, dateIndex: number, e: ReactTouchEvent) => {
      const touch = e.touches[0];
      startDrag(rowIndex, dateIndex, touch.clientX, touch.clientY);
    },
    [startDrag],
  );

  const handleTouchMove = useCallback(
    (e: ReactTouchEvent) => {
      const touch = e.touches[0];
      moveDrag(touch.clientX, touch.clientY, 10);
    },
    [moveDrag],
  );

  const handleMouseDown = useCallback(
    (rowIndex: number, dateIndex: number, e: ReactMouseEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      startDrag(rowIndex, dateIndex, e.clientX, e.clientY);
    },
    [startDrag],
  );

  const handleMouseMove = useCallback(
    (e: ReactMouseEvent) => moveDrag(e.clientX, e.clientY, 5),
    [moveDrag],
  );

  const isInDrag = useCallback(
    (rowIndex: number, dateIndex: number) =>
      isDragging &&
      dragBounds !== null &&
      dateIndex === dragBounds.dateIndex &&
      rowIndex >= dragBounds.minRow &&
      rowIndex <= dragBounds.maxRow,
    [isDragging, dragBounds],
  );

  return {
    isDragging,
    dragBounds,
    isInDrag,
    handleCellClick,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd: endDrag,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp: endDrag,
  };
}

/** The row at a height in one column, or null above and below the grid. */
function findRowAt(
  grid: HTMLElement | null,
  dateIndex: number,
  clientY: number,
): number | null {
  const cells = grid?.querySelectorAll<HTMLElement>(
    `[data-cell][data-date="${dateIndex}"]`,
  );
  for (const cell of cells ?? []) {
    const { top, bottom } = cell.getBoundingClientRect();
    if (clientY >= top && clientY <= bottom) return Number(cell.dataset.row);
  }
  return null;
}
