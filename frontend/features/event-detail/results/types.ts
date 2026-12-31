import type { ReactNode } from "react";
import { TimeSlot, Vote, Participant } from "@/components/time-grid/types";
import type { EventSlotUnit, TimeGranularity } from "@/types/event";
import type { CellSelectionState } from "./ui/cellSelectionStyles";

export type ResultsAvailabilityMode = "available" | "unavailable";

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
  getSelectionState: (slotIds: string[]) => CellSelectionState;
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
