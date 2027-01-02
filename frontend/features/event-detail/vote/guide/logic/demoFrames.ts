import type { DemoCell } from "./demoCells";
import {
  centerOf,
  type Box,
} from "@/features/event-detail/guide/logic/guideArea";
import {
  dragFrames,
  tapFrames,
  type HandFrame,
} from "@/features/event-detail/guide/logic/handFrames";
import type { SlotMatrixDragRect } from "../../time-grid/logic/slotMatrixRows";

/** What the grid shows in place of its real state during the demo. */
export interface DemoGridState {
  slotIds: ReadonlySet<string>;
  isDragging: boolean;
  dragRect: SlotMatrixDragRect | null;
  /** Whether the first cells have moved behind the header. */
  isScrolled: boolean;
}

export interface DemoSwipe {
  /** Where a finger can scroll the page. */
  strip: Box;
  distance: number;
}

/** Where the hand acts out its gestures. */
export interface SelectDemoSpots {
  /** By row, then column; empty when no cell is in view. */
  cells: DemoCell[][];
  /** A date or weekday, with every cell it selects. */
  date?: DemoCell;
  /** Omit when there is nothing to teach or nowhere to scroll. */
  swipe?: DemoSwipe;
}

export type DemoGesture = "drag" | "tapDate" | "swipe" | "openTools";

export interface DemoFrame extends HandFrame {
  gesture: DemoGesture;
  grid: DemoGridState;
  /** How far the cells have moved up, over moveMs; omit for not at all. */
  scrolledBy?: number;
}

const SWIPE_START = 0.8;

const IDLE_GRID: DemoGridState = {
  slotIds: new Set(),
  isDragging: false,
  dragRect: null,
  isScrolled: false,
};

/** One round: drag across the cells, tap a date, then swipe the page. */
export function buildSelectFrames({
  cells,
  date,
  swipe,
}: SelectDemoSpots): DemoFrame[] {
  return [
    ...(cells.length > 0 ? dragCellsFrames(cells) : []),
    ...(date ? tapDateFrames(date) : []),
    ...(swipe ? swipeFrames(swipe) : []),
  ];
}

/** Played once: the hand comes up to the button and taps it. */
export function buildOpenToolsFrames(button: Box): DemoFrame[] {
  const target = centerOf(button);
  const base = {
    gesture: "openTools" as const,
    grid: IDLE_GRID,
    isPressed: false,
  };
  const start = { x: target.x - 40, y: target.y + 90 };
  return [
    { ...base, ...start, isVisible: false, moveMs: 0, durationMs: 150 },
    { ...base, ...target, isVisible: true, moveMs: 400, durationMs: 500 },
    {
      ...base,
      ...target,
      isVisible: true,
      isPressed: true,
      moveMs: 0,
      durationMs: 200,
    },
  ];
}

/** The hand fades from the button while the open menu is explained. */
export function buildLeaveToolsFrames(button: Box): DemoFrame[] {
  return buildOpenToolsFrames(button)
    .slice(-1)
    .map((frame) => ({ ...frame, isVisible: false, isPressed: false }));
}

function dragCellsFrames(cells: DemoCell[][]): DemoFrame[] {
  const lastRow = cells.length - 1;
  const lastColumn = cells[0].length - 1;
  const path = [{ row: 0, column: 0 }];
  let { row, column } = path[0];
  while (row < lastRow || column < lastColumn) {
    const goesAcross =
      column < lastColumn && (row === lastRow || column <= row);
    if (goesAcross) column += 1;
    else row += 1;
    path.push({ row, column });
  }

  const steps = path.map((to) => ({
    box: cells[to.row][to.column].box,
    state: gridDraggedTo(cells, to),
  }));
  const released = {
    ...steps[steps.length - 1].state,
    isDragging: false,
    dragRect: null,
  };
  return dragFrames(steps, { idle: IDLE_GRID, released }).map(
    ({ state, ...frame }) => ({ ...frame, gesture: "drag", grid: state }),
  );
}

function gridDraggedTo(
  cells: DemoCell[][],
  to: { row: number; column: number },
): DemoGridState {
  const covered = cells
    .slice(0, to.row + 1)
    .flatMap((row) => row.slice(0, to.column + 1));
  const from = cells[0][0].position;
  const end = cells[to.row][to.column].position;
  return {
    slotIds: new Set(covered.flatMap(({ slotIds }) => slotIds)),
    isDragging: true,
    dragRect:
      from && end
        ? {
            minRow: from.row,
            maxRow: end.row,
            minDate: from.date,
            maxDate: end.date,
          }
        : null,
    isScrolled: false,
  };
}

function tapDateFrames({ box, slotIds }: DemoCell): DemoFrame[] {
  const tapped = { ...IDLE_GRID, slotIds: new Set(slotIds) };
  return tapFrames(box, { idle: IDLE_GRID, tapped }).map(
    ({ state, ...frame }) => ({ ...frame, gesture: "tapDate", grid: state }),
  );
}

function swipeFrames({ strip, distance }: DemoSwipe): DemoFrame[] {
  const { x } = centerOf(strip);
  const startY = strip.top + (strip.bottom - strip.top) * SWIPE_START;
  const low = { x, y: startY };
  const high = { x, y: startY - distance };
  const base = {
    gesture: "swipe" as const,
    grid: IDLE_GRID,
  };
  const scrolled = { ...IDLE_GRID, isScrolled: true };
  return [
    {
      ...base,
      ...low,
      isVisible: false,
      isPressed: false,
      moveMs: 0,
      durationMs: 50,
    },
    {
      ...base,
      ...low,
      isVisible: true,
      isPressed: false,
      moveMs: 0,
      durationMs: 350,
    },
    {
      ...base,
      ...low,
      isVisible: true,
      isPressed: true,
      moveMs: 0,
      durationMs: 150,
    },
    // The cells move as far as the finger that drags it.
    {
      ...base,
      ...high,
      scrolledBy: distance,
      grid: scrolled,
      isVisible: true,
      isPressed: true,
      moveMs: 500,
      durationMs: 530,
    },
    {
      ...base,
      ...high,
      scrolledBy: distance,
      grid: scrolled,
      isVisible: true,
      isPressed: false,
      moveMs: 0,
      durationMs: 450,
    },
    {
      ...base,
      ...high,
      grid: scrolled,
      isVisible: false,
      isPressed: false,
      moveMs: 350,
      durationMs: 400,
    },
  ];
}

/** As far as the hand can swipe the strip, or the cells can move. */
export function swipeDistance(strip: Box, room: number): number {
  const reach = (strip.bottom - strip.top) * (SWIPE_START - 0.15);
  return Math.min(reach, room);
}
