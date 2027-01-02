import { boxOf } from "@/features/event-detail/guide/logic/guideArea";
import type { VerticalRange } from "@/features/event-detail/guide/logic/cellRuns";
import { timeCellKey } from "../../logic/timeCellKey";
import {
  pickDemoColumn,
  pickDemoDays,
  type DemoCell,
} from "../logic/resultsDemo";

/** Finds cells in view to act out the gestures on, in the order of a drag. */
export function readDemoCells(
  cells: HTMLElement,
  view: VerticalRange,
): DemoCell[] {
  const read = (selector: string, keyOf: (data: DOMStringMap) => string) =>
    [...cells.querySelectorAll<HTMLElement>(selector)].map((element) => ({
      key: keyOf(element.dataset),
      box: boxOf(element),
      count: Number(element.dataset.count),
    }));

  const timeCells = read("[data-cell]", ({ row, date }) =>
    timeCellKey(Number(row), Number(date)),
  );
  return timeCells.length > 0
    ? pickDemoColumn(timeCells, view)
    : pickDemoDays(
        read("[data-result-day]", ({ resultDay = "" }) => resultDay),
        view,
      );
}
