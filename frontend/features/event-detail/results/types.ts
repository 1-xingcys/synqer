import type { ReactNode } from "react";
import type { TimeSlot } from "@/components/time-grid/types";
import type { Vote, Participant } from "@/lib/event/votes";
import type { EventSlotUnit, TimeGranularity } from "@/types/event";

export type ResultsAvailabilityMode = "available" | "unavailable";

/** How a cell relates to the event time the host picked. */
export type ConfirmationState =
  | "none"
  | "committed"
  | "staged-add"
  | "staged-remove";

export type HighlightedConfirmationState = Exclude<ConfirmationState, "none">;

/** What the visitor picked, ready for the detail modal. */
export interface ResultsSelection {
  slotIds: string[];
  dateLabel: string;
  /** Absent for all-day events. */
  timeLabel?: string;
  /** Covers more than one column or day. */
  isRange: boolean;
}

/** What the time grid and the all-day calendar both render from. */
export interface ResultsLayoutProps {
  slots: TimeSlot[];
  mode: ResultsAvailabilityMode;
  /** The count drawn in the strongest colour. */
  maxCount: number;
  getCount: (slotIds: string[], mode: ResultsAvailabilityMode) => number;
  getConfirmationState: (slotIds: string[]) => ConfirmationState;
  onSelect: (selection: ResultsSelection) => void;
}

export interface ResultsViewProps {
  slotUnit: EventSlotUnit;
  slots: TimeSlot[];
  votes: Vote[];
  participants: Participant[];
  // Event ID for share link
  eventId: string;
  // Host-set view defaults, used to seed the URL params on first visit
  defaultGranularity: TimeGranularity;
  defaultMode: ResultsAvailabilityMode;
  // Caller-provided hint shown above the grid. Kept as a prop so this shared
  // component stays decoupled from feature-specific (hosted/joined) copy.
  tip?: ReactNode;
  // Host-only props for adding time ranges to event time
  canAddToEventTime?: boolean;
  isVotingPhase?: boolean;
  onAddToEventTime?: (slotIds: string[]) => Promise<boolean>;
  // Committed slot IDs to display with persistent highlight
  committedSlotIds?: Set<string>;
  // Staged slot IDs to display with draft highlight
  stagedSlotIds?: Set<string> | null;
  // Baseline slot IDs for the staged draft
  stagedBaselineSlotIds?: Set<string> | null;
}
