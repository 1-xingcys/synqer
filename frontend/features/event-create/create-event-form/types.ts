import type {
  EventSlotUnit,
  EventType,
  VoteMode,
  Weekday,
} from "@/types/event";
import type { CalendarDay } from "@/lib/time";
import type { TimeGranularity } from "@/types/event";

export const TITLE_MAX_LENGTH = 50;

/** LINE group binding is temporarily disabled; flip to true to restore it. */
export const LINE_GROUP_BINDING_ENABLED: boolean = false;

/** Default voting window: a plain 09:00-17:00 working day. */
export const DEFAULT_START_TIME = "09:00";
export const DEFAULT_END_TIME = "17:00";

export const DEFAULT_EVENT_TYPE: EventType = "ONE_TIME";
export const DEFAULT_WEEKDAYS: Weekday[] = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
];

/** Mirrors the backend limit on one-time events. */
export const MAX_CANDIDATE_DATES = 92;

export interface CreateEventFormData {
  eventType: EventType;
  title: string;
  description: string;
  /** Candidate days of a one-time event, unique and ascending. */
  dates: CalendarDay[];
  weekdays: Weekday[];
  /** Read through `isAllDayForm`: weekly events ignore it. */
  slotUnit: EventSlotUnit;
  startTime: string;
  endTime: string;
  timeZone: string;

  // Grid view defaults participants start from
  defaultGranularityMin: TimeGranularity;
  defaultVoteMode: VoteMode;

  /** Whether committing a vote posts a notice into the voter's chat. */
  shareVoteToChat: boolean;

  // Voting deadline fields
  votingDeadlineEnabled: boolean;
  votingDeadline: CalendarDay | null;
  votingDeadlineTime: string | null;
  /**
   * Set once the host edits the deadline by hand, which stops it from
   * tracking the event schedule. Not part of the unsaved-changes comparison.
   */
  votingDeadlineTouched: boolean;
  lineGroupId: string | null;
  selectedLineUserIds: string[];
}

/** Weekly events are always timed, whatever the switch was left at. */
export function isAllDayForm(
  formData: Pick<CreateEventFormData, "eventType" | "slotUnit">,
): boolean {
  return formData.eventType === "ONE_TIME" && formData.slotUnit === "DAY";
}
