import type { Box } from "@/features/event-detail/guide/logic/guideArea";
import {
  dragFrames,
  tapFrames,
  type FrameWithState,
  type HandFrame,
} from "@/features/event-detail/guide/logic/handFrames";
import {
  DRAG_COLUMNS,
  isInView,
  rowsInView,
  splitIntoRuns,
  type VerticalRange,
} from "@/features/event-detail/guide/logic/cellRuns";

export interface DemoCell {
  /** What the layout calls the cell. */
  key: string;
  box: Box;
  count: number;
}

export interface ResultsDemoFrame extends HandFrame {
  /** The cells shown as selected. */
  selectedCells: ReadonlySet<string>;
}

const DRAG_ROWS = 3;
const NO_CELLS: ReadonlySet<string> = new Set();

/** The top of the column with the highest counts, so there is one to read. */
export function pickDemoColumn(
  cells: DemoCell[],
  view: VerticalRange,
): DemoCell[] {
  const columns = new Map<number, DemoCell[]>();
  for (const cell of cells) {
    if (!isInView(cell.box, view)) continue;
    const { left } = cell.box;
    columns.set(left, [...(columns.get(left) ?? []), cell]);
  }
  return highestCounts(
    [...columns.values()].map((column) =>
      column.sort((a, b) => a.box.top - b.box.top).slice(0, DRAG_ROWS),
    ),
  );
}

/** The neighbouring days with the highest counts. */
export function pickDemoDays(
  days: DemoCell[],
  view: VerticalRange,
): DemoCell[] {
  return highestCounts(
    rowsInView(days, view)
      .flatMap(splitIntoRuns)
      .flatMap((run) =>
        run.map((_, start) => run.slice(start, start + DRAG_COLUMNS)),
      ),
  );
}

/** On a tie, the longest and then the first. */
function highestCounts(options: DemoCell[][]): DemoCell[] {
  const total = (cells: DemoCell[]) =>
    cells.reduce((sum, { count }) => sum + count, 0);
  return options.reduce<DemoCell[]>((best, cells) => {
    const difference = total(cells) - total(best);
    const isBetter =
      difference > 0 || (difference === 0 && cells.length > best.length);
    return isBetter ? cells : best;
  }, []);
}

/** One round: tap the first cell, then drag across all of them. */
export function buildCellsFrames(cells: DemoCell[]): ResultsDemoFrame[] {
  if (cells.length === 0) return [];
  const steps = cells.map(({ box }, index) => ({
    box,
    state: new Set(cells.slice(0, index + 1).map(({ key }) => key)),
  }));
  const tap = tapFrames(cells[0].box, {
    idle: NO_CELLS,
    tapped: steps[0].state,
  });
  const drag =
    cells.length > 1
      ? dragFrames(steps, {
          idle: NO_CELLS,
          released: steps[steps.length - 1].state,
        })
      : [];
  return [...toFrames("tap", tap), ...toFrames("drag", drag)];
}

export function buildFilterFrames(button: Box): ResultsDemoFrame[] {
  return toFrames(
    "tapFilter",
    tapFrames(button, { idle: NO_CELLS, tapped: NO_CELLS }),
  );
}

function toFrames(
  gesture: string,
  frames: FrameWithState<ReadonlySet<string>>[],
): ResultsDemoFrame[] {
  return frames.map(({ state, ...frame }) => ({
    ...frame,
    gesture,
    selectedCells: state,
  }));
}
