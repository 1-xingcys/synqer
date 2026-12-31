"use client";

import type { VoteLayoutProps } from "../types";
import { useVoteMutations } from "../api/useVoteMutations";
import { useVoteSelection } from "./useVoteSelection";

/**
 * The visitor's vote: draft, commit, mode and selection. Works on slot ids and
 * knows nothing about how the slots are laid out.
 */
export function useMyVote({
  slots,
  votes,
  stagedVote,
  currentUserHasVoted,
  eventId,
  currentUserId,
  eventTitle,
  defaultVoteMode,
  shareVoteToChat,
}: VoteLayoutProps) {
  const {
    committedSlots,
    stagedSlots,
    hasStagedVoteDraft,
    commitFeedback,
    updateStagedVotes,
    commitStagedVotes,
    isCommitting,
  } = useVoteMutations({
    eventId,
    currentUserId,
    eventTitle,
    votes,
    stagedVote,
    shareVoteToChat,
  });

  const selection = useVoteSelection({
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
