import type { EventSlotAxisType, Weekday } from "@/types/event";
import type { AxisSpan } from "@/lib/event/axisSpan";

export interface GridAxisColumn {
  /** Stable key for grouping and lookup; see axisSpanKey. */
  key: string;
  axis: AxisSpan;
}

export interface MergedTimeRow {
  startMinute: number;
  endMinute: number;
  slotIndices: number[]; // indices of the original 15-min slots
  height: number; // relative height (1 = 15min, 2 = 30min, 4 = 60min)
}

export interface TimeSlot {
  id: string;
  axisType: EventSlotAxisType;
  axisDate?: string | null;
  axisWeekday?: Weekday | null;
  startMinute: number;
  endMinute: number;
  index: number;
}
