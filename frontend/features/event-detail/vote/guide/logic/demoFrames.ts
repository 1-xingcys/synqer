import type { DemoCell } from "./demoCells";
import { centerOf, type Box } from "./guideArea";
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

export interface DemoFrame {
  gesture: DemoGesture;
  x: number;
  y: number;
  isVisible: boolean;
  isPressed: boolean;
  grid: DemoGridState;
  /** How far the cells have moved up; omit for not at all. */
  scrolledBy?: number;
  /** How long the hand and the cells take to get here; 0 jumps. */
  moveMs: number;
  durationMs: number;
}

const DRAG_STEP_MS = 350;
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
    ...(cells.length > 0 ? dragFrames(cells) : []),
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
    { ...base, ...start, isVisible: false, moveMs: 0, durationMs: 300 },
    { ...base, ...target, isVisible: true, moveMs: 500, durationMs: 700 },
    {
      ...base,
      ...target,
      isVisible: true,
      isPressed: true,
      moveMs: 0,
      durationMs: 300,
    },
  ];
}

/** The hand fades from the button while the open menu is explained. */
export function buildLeaveToolsFrames(button: Box): DemoFrame[] {
  return buildOpenToolsFrames(button)
    .slice(-1)
    .map((frame) => ({ ...frame, isVisible: false, isPressed: false }));
}

function dragFrames(cells: DemoCell[][]): DemoFrame[] {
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
    at: {
      gesture: "drag" as const,
      ...centerOf(cells[to.row][to.column].box),
      isVisible: true,
      isPressed: true,
      moveMs: DRAG_STEP_MS,
    },
    grid: gridDraggedTo(cells, to),
  }));
  const first = steps[0];
  const last = steps[steps.length - 1];
  const rest = { isPressed: false, moveMs: 0 };
  return [
    {
      ...first.at,
      ...rest,
      isVisible: false,
      grid: IDLE_GRID,
      durationMs: 50,
    },
    { ...first.at, ...rest, grid: IDLE_GRID, durationMs: 600 },
    { ...first.at, grid: first.grid, durationMs: DRAG_STEP_MS },
    // A cell joins once the hand is over its edge, halfway there.
    ...steps.slice(1).flatMap(({ at, grid }, index) => [
      {
        ...at,
        grid: steps[index].grid,
        durationMs: DRAG_STEP_MS / 2,
      },
      { ...at, grid, durationMs: DRAG_STEP_MS / 2 },
    ]),
    {
      ...last.at,
      ...rest,
      grid: { ...last.grid, isDragging: false, dragRect: null },
      durationMs: 1000,
    },
    {
      ...last.at,
      ...rest,
      isVisible: false,
      grid: IDLE_GRID,
      durationMs: 400,
    },
  ];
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
  const at = { gesture: "tapDate" as const, ...centerOf(box), moveMs: 0 };
  const grid = { ...IDLE_GRID, slotIds: new Set(slotIds) };
  return [
    {
      ...at,
      isVisible: false,
      isPressed: false,
      grid: IDLE_GRID,
      durationMs: 50,
    },
    {
      ...at,
      isVisible: true,
      isPressed: false,
      grid: IDLE_GRID,
      durationMs: 700,
    },
    {
      ...at,
      isVisible: true,
      isPressed: true,
      grid: IDLE_GRID,
      durationMs: 200,
    },
    {
      ...at,
      isVisible: true,
      isPressed: false,
      grid,
      durationMs: 1400,
    },
    {
      ...at,
      isVisible: false,
      isPressed: false,
      grid: IDLE_GRID,
      durationMs: 400,
    },
  ];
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
      durationMs: 600,
    },
    {
      ...base,
      ...low,
      isVisible: true,
      isPressed: true,
      moveMs: 0,
      durationMs: 250,
    },
    // The cells move as far as the finger that drags it.
    {
      ...base,
      ...high,
      scrolledBy: distance,
      grid: scrolled,
      isVisible: true,
      isPressed: true,
      moveMs: 800,
      durationMs: 850,
    },
    {
      ...base,
      ...high,
      scrolledBy: distance,
      grid: scrolled,
      isVisible: true,
      isPressed: false,
      moveMs: 0,
      durationMs: 900,
    },
    {
      ...base,
      ...high,
      grid: scrolled,
      isVisible: false,
      isPressed: false,
      moveMs: 500,
      durationMs: 650,
    },
  ];
}

/** As far as the hand can swipe the strip, or the cells can move. */
export function swipeDistance(strip: Box, room: number): number {
  const reach = (strip.bottom - strip.top) * (SWIPE_START - 0.15);
  return Math.min(reach, room);
}
