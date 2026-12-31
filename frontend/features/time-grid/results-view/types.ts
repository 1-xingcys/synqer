import type { ReactNode } from "react";
import type { AxisSpan } from "@/lib/event/axisSpan";
import { TimeSlot, Vote, Participant } from "../types";
import type { TimeGranularity } from "@/types/event";

export type ResultsAvailabilityMode = "available" | "unavailable";

export interface SlotRangeInfo {
  axes: AxisSpan[];
  startTime: number;
  endTime: number;
  slotIds: string[];
}

export interface ResultsViewProps {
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
  onAddToEventTime?: (info: SlotRangeInfo) => Promise<boolean>;
  // Committed slot IDs to display with persistent highlight
  committedSlotIds?: Set<string>;
  // Staged slot IDs to display with draft highlight
  stagedSlotIds?: Set<string> | null;
  // Baseline slot IDs for the staged draft
  stagedBaselineSlotIds?: Set<string> | null;
}
