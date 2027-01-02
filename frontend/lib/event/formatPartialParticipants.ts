import {
  formatLocalizedRangeLabel,
  formatShortDaySpan,
} from "@/lib/event/event-time";
import type { HostedResultPartialParticipant } from "@/lib/event/hostedEventResultSummary";
import type { SlotRange } from "@/lib/event/slotRange";
import { formatMinutesToTime } from "@/lib/time";
import type { EventSlotUnit } from "@/types/event";

function formatAvailableRange(
  { axis, startMinute, endMinute }: SlotRange,
  slotUnit: EventSlotUnit,
  locale: string,
): string {
  // The day is left out: these times follow the range they belong to.
  if (slotUnit === "TIME") {
    return `${formatMinutesToTime(startMinute)}–${formatMinutesToTime(endMinute)}`;
  }
  // Weekdays only satisfy the type: a whole weekday is one slot, never partial.
  return axis.axisType === "DATE"
    ? formatShortDaySpan(axis.startDay, axis.endDay, locale)
    : formatLocalizedRangeLabel(
        { ...axis, startMinute, endMinute, slotUnit },
        locale,
      );
}

/** Each person with when they can make it: "小安（可以 19:00–20:00）". */
export function formatPartialParticipants(
  participants: HostedResultPartialParticipant[],
  slotUnit: EventSlotUnit,
  locale: string,
): string {
  const isZhTw = locale === "zh-TW";
  return participants
    .map(({ name, availableRanges }) => {
      const ranges = availableRanges
        .map((range) => formatAvailableRange(range, slotUnit, locale))
        .join(isZhTw ? "、" : ", ");
      return isZhTw
        ? `${name}（可以 ${ranges}）`
        : `${name} (available ${ranges})`;
    })
    .join("、");
}
