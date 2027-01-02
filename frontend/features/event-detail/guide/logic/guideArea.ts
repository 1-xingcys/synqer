export interface GuideArea {
  top: number;
  left: number;
  width: number;
  height: number;
}

export type Box = Pick<DOMRect, "top" | "left" | "right" | "bottom">;

/** Enough cells to show what to tap, with room left for the card. */
const MAX_CELLS_HEIGHT = 144;
const PADDING = 4;

/** The dates and the first cells under them, which may be scrolled behind. */
export function datesAndCellsBox(dates: Box, cells: Box): Box {
  return {
    top: dates.top,
    left: Math.min(dates.left, cells.left),
    right: Math.max(dates.right, cells.right),
    bottom: Math.max(
      dates.bottom,
      Math.min(cells.bottom, dates.bottom + MAX_CELLS_HEIGHT),
    ),
  };
}

export function toGuideArea(box: Box, padding = PADDING): GuideArea {
  return {
    top: box.top - padding,
    left: box.left - padding,
    width: box.right - box.left + padding * 2,
    height: box.bottom - box.top + padding * 2,
  };
}

export function isSameArea(a: GuideArea | null, b: GuideArea | null): boolean {
  if (!a || !b) return a === b;
  return (
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.height === b.height
  );
}

export function centerOf(box: Box) {
  return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
}

/** A box as it is on the screen right now. */
export const boxOf = (element: Element): Box => element.getBoundingClientRect();
