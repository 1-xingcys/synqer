import type { TimeSlot } from "@/components/time-grid/types";
import type { Vote } from "@/lib/event/votes";
import type { WallClock } from "@/lib/time";
import type {
  EventCapabilities,
  TimeGranularity,
  VoteMode,
} from "@/types/event";

export interface StagedVote {
  slotIds: string[];
  baselineSlotIds: string[];
  updatedAt: string;
}

export type CommitFeedback = "idle" | "success" | "error";

/** A mode change to announce. */
export interface ModeNotice {
  /** Changes with every notice, so repeating one plays it again. */
  id: number;
  type: "switched" | "allAvailable";
  mode: VoteMode;
}

/** What a vote needs, however the slots are laid out. */
export interface VoteLayoutProps {
  slots: TimeSlot[];
  votes: Vote[];
  stagedVote: StagedVote | null;
  currentUserHasVoted: boolean;
  currentUserId: string;
  eventId: string;
  eventTitle: string;
  defaultVoteMode: VoteMode;
  /** Host preference: whether committing a vote posts a notice into the chat. */
  shareVoteToChat: boolean;
  /** Whether the voter has been shown how the page works. */
  hasSeenVoteGuide: boolean;
}

export interface VoteCalendarProps extends VoteLayoutProps {
  votingDeadline: WallClock | null;
}

export interface VoteTimeGridProps extends VoteLayoutProps {
  timeZone: string;
  capabilities: EventCapabilities;
  defaultGranularity: TimeGranularity;
  votingDeadline: WallClock | null;
}
