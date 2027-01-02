import type { Box } from "./guideArea";

const ADJACENT_PX = 8;
const ROUNDING_PX = 1;

/** The most columns to drag across. */
export const DRAG_COLUMNS = 3;

export type VerticalRange = Pick<Box, "top" | "bottom">;

/** Whether all of the box is in view. */
export function isInView(box: Box, view: VerticalRange): boolean {
  return (
    box.top >= view.top - ROUNDING_PX && box.bottom <= view.bottom + ROUNDING_PX
  );
}

/** Rows that are fully in view, from the top, each from the left. */
export function rowsInView<Cell extends { box: Box }>(
  cells: Cell[],
  view: VerticalRange,
): Cell[][] {
  const rows = new Map<number, Cell[]>();
  for (const cell of cells) {
    if (!isInView(cell.box, view)) continue;
    const key = Math.round(cell.box.top);
    rows.set(key, [...(rows.get(key) ?? []), cell]);
  }
  return [...rows.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, row]) => row.sort((a, b) => a.box.left - b.box.left));
}

/** Splits a row wherever a cell is missing. */
export function splitIntoRuns<Cell extends { box: Box }>(
  row: Cell[],
): Cell[][] {
  const runs: Cell[][] = [];
  for (const cell of row) {
    const run = runs[runs.length - 1];
    const previous = run?.[run.length - 1];
    if (previous && cell.box.left - previous.box.right < ADJACENT_PX)
      run.push(cell);
    else runs.push([cell]);
  }
  return runs;
}
