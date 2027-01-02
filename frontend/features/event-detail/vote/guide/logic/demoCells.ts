import {
  DRAG_COLUMNS,
  rowsInView,
  splitIntoRuns,
  type VerticalRange,
} from "@/features/event-detail/guide/logic/cellRuns";
import {
  centerOf,
  type Box,
} from "@/features/event-detail/guide/logic/guideArea";

export interface DemoCell {
  box: Box;
  slotIds: string[];
  /** Omit when the layout has no rectangle to outline. */
  position?: { row: number; date: number };
}

/** The cells to drag across: the widest run of neighbours that is in view. */
export function pickDemoCells(
  cells: DemoCell[],
  view: VerticalRange,
  maxRows: number,
): DemoCell[][] {
  const runs = rowsInView(cells, view).map(firstLongestRun);
  if (runs.length === 0) return [];

  const columns = Math.max(...runs.map((run) => run.length));
  const start = runs.findIndex((run) => run.length === columns);
  // A single column is dragged down instead, so it gets one row more.
  const rowCount = columns === 1 && maxRows > 1 ? maxRows + 1 : maxRows;
  const picked: DemoCell[][] = [];
  for (const run of runs.slice(start, start + rowCount)) {
    const isBelow = run[0].box.left === runs[start][0].box.left;
    if (run.length !== columns || !isBelow) break;
    picked.push(run);
  }
  return picked;
}

function firstLongestRun(row: DemoCell[]): DemoCell[] {
  return splitIntoRuns(row)
    .reduce((longest, run) => (run.length > longest.length ? run : longest))
    .slice(0, DRAG_COLUMNS);
}

/** The date or weekday above a cell, with every slot in its column. */
export function pickDemoDate(
  dates: Box[],
  cells: DemoCell[],
  below: DemoCell,
): DemoCell | undefined {
  const { x } = centerOf(below.box);
  const isInColumn = ({ left, right }: Box) => left <= x && x <= right;
  const box = dates.find(isInColumn);
  return (
    box && {
      box,
      slotIds: cells
        .filter((cell) => isInColumn(cell.box))
        .flatMap(({ slotIds }) => slotIds),
    }
  );
}
