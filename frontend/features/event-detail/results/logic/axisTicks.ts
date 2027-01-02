import type { TimeSlot } from "@/components/time-grid/types";
import { axisSpanOfSlot } from "@/lib/event/axisSpan";
import { formatAxisKeyLabel } from "@/lib/event/event-presentation";
import { formatMinutesToTime } from "@/lib/time/minuteOfDay";
import type { EventSlotUnit } from "@/types/event";
import type { CountStretch } from "./attendance";

export interface AxisTick {
  /** Slots from the start of the run; days are labelled at their middle. */
  position: number;
  label: string;
}

/** Shares of the full width that keep two labels from touching. */
const MIN_TIME_GAP = 0.2;
const MIN_DAY_GAP = 0.13;

/**
 * Labels for the axis above the strips, one list per run. Labels that would
 * overlap are left out, the ends and the best stretch being kept first.
 */
export function buildAxisTicks({
  runs,
  countsByRun,
  slotUnit,
  locale,
}: {
  runs: TimeSlot[][];
  countsByRun: CountStretch[][];
  slotUnit: EventSlotUnit;
  locale: string;
}): AxisTick[][] {
  const isAllDay = slotUnit === "DAY";
  const total = runs.flat().length;

  let offset = 0;
  const candidates = runs.flatMap((run, runIndex) => {
    const runOffset = offset;
    offset += run.length;
    const toTick = (position: number, label: string, priority: number) => ({
      runIndex,
      position,
      label,
      priority,
      at: runOffset + position,
    });

    if (isAllDay) {
      return run.map((slot, index) => {
        const axis = axisSpanOfSlot(slot);
        const at = runOffset + index;
        return toTick(
          index + 0.5,
          axis ? formatAxisKeyLabel(axis, locale) : "",
          at === 0 || at === total - 1 ? 0 : 1,
        );
      });
    }

    const timeAt = (position: number) =>
      formatMinutesToTime(
        position === run.length
          ? run[position - 1].endMinute
          : run[position].startMinute,
      );
    return [
      toTick(0, timeAt(0), 0),
      toTick(run.length, timeAt(run.length), 0),
      ...countsByRun[runIndex].flatMap(({ start, length, isBest }) =>
        [start, start + length].map((position) =>
          toTick(position, timeAt(position), isBest ? 1 : 2),
        ),
      ),
    ];
  });

  const minGap = total * (isAllDay ? MIN_DAY_GAP : MIN_TIME_GAP);
  const kept: typeof candidates = [];
  for (const tick of candidates.sort((a, b) => a.priority - b.priority)) {
    if (kept.every((other) => Math.abs(other.at - tick.at) >= minGap)) {
      kept.push(tick);
    }
  }
  return runs.map((_, index) =>
    kept
      .filter((tick) => tick.runIndex === index)
      .sort((a, b) => a.position - b.position)
      .map(({ position, label }) => ({ position, label })),
  );
}
