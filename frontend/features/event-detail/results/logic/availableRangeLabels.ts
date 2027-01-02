import type { TimeSlot } from "@/components/time-grid/types";
import { axisSpanOfSlot } from "@/lib/event/axisSpan";
import { formatMinuteRange } from "@/lib/event/event-time";
import type { EventSlotUnit } from "@/types/event";
import type { PartialAttendee } from "./attendance";
import { selectionDateLabels } from "./selectionDateLabels";

/** When someone can make it, as times or as days for an all-day event. */
export function availableRangeLabels({
  runs,
  stretchesByRun,
  slotUnit,
  locale,
}: {
  runs: TimeSlot[][];
  stretchesByRun: PartialAttendee["stretchesByRun"];
  slotUnit: EventSlotUnit;
  locale: string;
}): string[] {
  return stretchesByRun.flatMap((stretches, runIndex) =>
    stretches
      .filter(({ isAvailable }) => isAvailable)
      .flatMap(({ start, length }) => {
        const slots = runs[runIndex].slice(start, start + length);
        return slotUnit === "DAY"
          ? selectionDateLabels(
              slots.flatMap((slot) => axisSpanOfSlot(slot) ?? []),
              locale,
            )
          : formatMinuteRange(
              slots[0].startMinute,
              slots[slots.length - 1].endMinute,
            );
      }),
  );
}
