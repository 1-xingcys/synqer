import type { TimeSlot } from "@/components/time-grid/types";
import { axisSpanOfSlot } from "@/lib/event/axisSpan";
import { extendSlotRange, type SlotRange } from "@/lib/event/slotRange";
import type { EventSlotUnit } from "@/types/event";

/** Split ordered slots wherever time or candidate days are missing. */
export function splitIntoRuns(
  slots: TimeSlot[],
  slotUnit: EventSlotUnit,
): TimeSlot[][] {
  const runs: TimeSlot[][] = [];
  let range: SlotRange | null = null;
  for (const slot of slots) {
    const axis = axisSpanOfSlot(slot);
    if (!axis) continue;
    const next = {
      axis,
      startMinute: slot.startMinute,
      endMinute: slot.endMinute,
    };
    const extended: SlotRange | null =
      range && extendSlotRange(range, next, slotUnit);
    if (extended) runs[runs.length - 1].push(slot);
    else runs.push([slot]);
    range = extended ?? next;
  }
  return runs;
}
