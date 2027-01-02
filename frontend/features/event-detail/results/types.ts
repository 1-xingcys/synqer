import type { ReactNode, RefObject } from "react";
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
  /** One per run of days. */
  dateLabels: string[];
  /** Absent for all-day events. */
  timeLabel?: string;
}

/** What the time grid and the all-day calendar both render from. */
export interface ResultsLayoutProps {
  slots: TimeSlot[];
  mode: ResultsAvailabilityMode;
  /** The count drawn in the strongest colour. */
  maxCount: number;
  getCount: (slotIds: string[], mode: ResultsAvailabilityMode) => number;
  /** Whether someone who has to be there cannot make all of the slots. */
  isMissingRequired: (slotIds: string[]) => boolean;
  getConfirmationState: (slotIds: string[]) => ConfirmationState;
  onSelect: (selection: ResultsSelection) => void;
  toolsMenu: ReactNode;
  /** The dates or weekdays above the cells. */
  datesRef: RefObject<HTMLDivElement | null>;
  cellsRef: RefObject<HTMLDivElement | null>;
  /** Cells the guide shows as selected, or null for the real selection. */
  demoCells: ReadonlySet<string> | null;
}

export interface ResultsViewProps {
  slotUnit: EventSlotUnit;
  slots: TimeSlot[];
  votes: Vote[];
  participants: Participant[];
  // Event ID for share link
  eventId: string;
  // Host-set view default, used to seed the URL params on first visit
  defaultGranularity: TimeGranularity;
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
