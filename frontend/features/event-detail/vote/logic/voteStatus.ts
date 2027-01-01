import { VoteMode } from "@/types/event";
import type { CommitFeedback } from "../types";

export type VoteStatus =
  | "committed"
  | "staged"
  | "allAvailablePrompt"
  | "saveFailed"
  | "none";

interface VoteStatusInput {
  commitFeedback: CommitFeedback;
  isCommitting: boolean;
  hasStagedVoteDraft: boolean;
  hasCommittedVote: boolean;
  voteMode: VoteMode;
  /** All available was just chosen; its draft follows a moment later. */
  isMarkingAllAvailable: boolean;
  hasSaveFailed: boolean;
}

/** The one thing the status bar shows; what happened to a commit comes first. */
export function getVoteStatus({
  commitFeedback,
  isCommitting,
  hasStagedVoteDraft,
  hasCommittedVote,
  voteMode,
  isMarkingAllAvailable,
  hasSaveFailed,
}: VoteStatusInput): VoteStatus {
  if (commitFeedback === "success") return "committed";
  if (commitFeedback === "error" || isCommitting || hasStagedVoteDraft) {
    return "staged";
  }
  // Holding the prompt until the draft arrives keeps the grid from jumping.
  if (
    !hasCommittedVote &&
    (voteMode === VoteMode.UNAVAILABLE || isMarkingAllAvailable)
  ) {
    return "allAvailablePrompt";
  }
  return hasSaveFailed ? "saveFailed" : "none";
}
