"use client";

import type { VoteSessionProps } from "@/components/time-grid/types";
import { useOptimisticVoting } from "../api/useOptimisticVoting";
import { useSlotSelectionModel } from "./useSlotSelectionModel";

/**
 * The visitor's vote: draft, commit, mode and selection. Works on slot ids and
 * knows nothing about how the slots are laid out.
 */
export function useVoteSession({
  slots,
  votes,
  stagedVote,
  currentUserHasVoted,
  eventId,
  currentUserId,
  eventTitle,
  defaultVoteMode,
  shareVoteToChat,
}: VoteSessionProps) {
  const {
    committedSlots,
    stagedSlots,
    hasStagedVoteDraft,
    commitFeedback,
    updateStagedVotes,
    commitStagedVotes,
    isCommitting,
  } = useOptimisticVoting({
    eventId,
    currentUserId,
    eventTitle,
    votes,
    stagedVote,
    shareVoteToChat,
  });

  const selection = useSlotSelectionModel({
    slots,
    committedSlots,
    stagedSlots,
    hasStagedVoteDraft,
    hasVoted: currentUserHasVoted,
    initialVoteMode: defaultVoteMode,
    onSelectionCommit: updateStagedVotes,
  });

  return {
    ...selection,
    hasStagedVoteDraft,
    commitFeedback,
    commitStagedVotes,
    isCommitting,
  };
}
