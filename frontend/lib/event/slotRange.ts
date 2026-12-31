import {
  axisSpanKey,
  extendAxisSpan,
  type AxisSpan,
} from "@/lib/event/axisSpan";
import type { EventSlotUnit } from "@/types/event";

export type SlotRange = {
  axis: AxisSpan;
  startMinute: number;
  endMinute: number;
};

/** Continue `range` with `next`, or null when `next` starts a new range. */
export function extendSlotRange(
  range: SlotRange,
  next: SlotRange,
  slotUnit: EventSlotUnit,
): SlotRange | null {
  const { startMinute } = range;

  if (slotUnit === "DAY") {
    const axis = extendAxisSpan(range.axis, next.axis);
    return axis && { axis, startMinute, endMinute: next.endMinute };
  }

  // Times only join within one day: a range has a single start and end time.
  return axisSpanKey(range.axis) === axisSpanKey(next.axis) &&
    range.endMinute === next.startMinute
    ? { axis: range.axis, startMinute, endMinute: next.endMinute }
    : null;
}
