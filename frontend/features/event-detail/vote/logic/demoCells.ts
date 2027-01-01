import { centerOf, type Box } from "./guideArea";

export interface DemoCell {
  box: Box;
  slotIds: string[];
  /** Omit when the layout has no rectangle to outline. */
  position?: { row: number; date: number };
}

const DRAG_COLUMNS = 3;
const ADJACENT_PX = 8;
const ROUNDING_PX = 1;

/** The cells to drag across: the widest run of neighbours that is in view. */
export function pickDemoCells(
  cells: DemoCell[],
  view: { top: number; bottom: number },
  maxRows: number,
): DemoCell[][] {
  const rows = new Map<number, DemoCell[]>();
  for (const cell of cells) {
    const { top, bottom } = cell.box;
    if (top < view.top - ROUNDING_PX || bottom > view.bottom + ROUNDING_PX)
      continue;
    const key = Math.round(top);
    rows.set(key, [...(rows.get(key) ?? []), cell]);
  }
  const runs = [...rows.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, row]) => firstLongestRun(row));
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
  const sorted = [...row].sort((a, b) => a.box.left - b.box.left);
  let longest: DemoCell[] = [];
  let run: DemoCell[] = [];
  for (const cell of sorted) {
    const previous = run[run.length - 1];
    const isNext = previous && cell.box.left - previous.box.right < ADJACENT_PX;
    run = isNext ? [...run, cell] : [cell];
    if (run.length > longest.length) longest = run;
  }
  return longest.slice(0, DRAG_COLUMNS);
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
