import { pickDemoCells, pickDemoDate, type DemoCell } from "../logic/demoCells";
import {
  swipeDistance,
  type DemoSwipe,
  type SelectDemoSpots,
} from "../logic/demoFrames";
import type { GuideArea } from "../logic/guideArea";

/** Any less would not look like scrolling. */
const MIN_SCROLL = 48;

const boxOf = (element: Element) => element.getBoundingClientRect();

/** Whether the page scrolls, but not by swiping the cells. */
export function needsScrollHint(cells: HTMLElement): boolean {
  const room = document.documentElement.scrollHeight - window.innerHeight;
  return (
    room >= MIN_SCROLL &&
    window.matchMedia("(pointer: coarse)").matches &&
    isTimeGrid(readCells(cells))
  );
}

/** Finds where in the lit area to act out the gestures. */
export function readDemoSpots(
  area: GuideArea,
  dates: HTMLElement,
  cells: HTMLElement,
  withSwipe: boolean,
): SelectDemoSpots {
  const view = { top: boxOf(dates).bottom, bottom: area.top + area.height };
  const all = readCells(cells);
  const picked = pickDemoCells(all, view, isTimeGrid(all) ? 2 : 1);
  const lastCell = picked[0]?.[picked[0].length - 1];
  const dateBoxes = [...dates.querySelectorAll("button")].map(boxOf);

  return {
    cells: picked,
    date: lastCell && pickDemoDate(dateBoxes, all, lastCell),
    swipe: withSwipe ? findSwipe(view, dates, cells, all) : undefined,
  };
}

/** The times beside the cells, if the cells have room to slide. */
function findSwipe(
  view: { top: number; bottom: number },
  dates: HTMLElement,
  cells: HTMLElement,
  all: DemoCell[],
): DemoSwipe | undefined {
  // The cells slide behind the header and must still fill the lit area.
  const header = dates.closest(".sticky") ?? dates;
  const room = Math.min(
    boxOf(header).height,
    boxOf(cells).bottom - view.bottom,
  );
  if (room < MIN_SCROLL) return undefined;
  const strip = {
    ...view,
    left: boxOf(cells).left,
    right: Math.min(...all.map(({ box }) => box.left)),
  };
  return { strip, distance: swipeDistance(strip, room) };
}

function readCells(cells: HTMLElement): DemoCell[] {
  return [...cells.querySelectorAll<HTMLElement>("[data-slot-id]")].map(
    (element) => {
      const {
        slotId = "",
        mergedSlotIds,
        rowIndex,
        dateIndex,
      } = element.dataset;
      return {
        box: boxOf(element),
        slotIds: mergedSlotIds?.split(",") ?? [slotId],
        position:
          rowIndex === undefined
            ? undefined
            : { row: Number(rowIndex), date: Number(dateIndex) },
      };
    },
  );
}

const isTimeGrid = (cells: DemoCell[]) => cells[0]?.position !== undefined;
