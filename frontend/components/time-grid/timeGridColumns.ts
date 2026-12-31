import { getOrderedWeekdays } from "@/lib/event/event-time";
import { axisSpanKey, axisSpanOfSlot } from "@/lib/event/axisSpan";
import type { GridAxisColumn, TimeSlot } from "./types";

function warnInvalidSlot(slot: TimeSlot, reason: string) {
  console.warn(`[timeGrid] Skip invalid slot ${slot.id}: ${reason}`);
}

export const buildAxisColumns = (
  axisKeys: string[],
  slotsByAxis: Record<string, TimeSlot[]>,
): GridAxisColumn[] => {
  return axisKeys.flatMap((axisKey) => {
    const firstSlot = slotsByAxis[axisKey]?.[0];
    const axis = firstSlot && axisSpanOfSlot(firstSlot);

    return axis ? [{ key: axisKey, axis }] : [];
  });
};

export const sortAxisKeys = (
  axisKeys: string[],
  slotsByAxis: Record<string, TimeSlot[]>,
  locale: string,
): string[] => {
  return [...axisKeys].sort((left, right) => {
    const leftSlot = slotsByAxis[left]?.[0];
    const rightSlot = slotsByAxis[right]?.[0];

    if (
      leftSlot?.axisType === "WEEKDAY" &&
      rightSlot?.axisType === "WEEKDAY" &&
      leftSlot.axisWeekday &&
      rightSlot.axisWeekday
    ) {
      const orderedWeekdays = getOrderedWeekdays(locale);
      return (
        orderedWeekdays.indexOf(leftSlot.axisWeekday) -
        orderedWeekdays.indexOf(rightSlot.axisWeekday)
      );
    }

    return left.localeCompare(right);
  });
};

// Group slots by axis key
export const groupSlotsByAxis = (
  slots: TimeSlot[],
): Record<string, TimeSlot[]> => {
  return slots.reduce(
    (acc, slot) => {
      const span = axisSpanOfSlot(slot);
      if (!span) {
        warnInvalidSlot(slot, "missing axisDate");
        return acc;
      }

      const axisKey = axisSpanKey(span);
      if (!acc[axisKey]) acc[axisKey] = [];
      acc[axisKey].push(slot);
      return acc;
    },
    {} as Record<string, TimeSlot[]>,
  );
};
