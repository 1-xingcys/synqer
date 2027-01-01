"use client";

import { useCallback, useState } from "react";
import { VoteMode } from "@/types/event";
import type { VoteLayoutProps } from "../types";
import { useVoteMutations } from "../api/useVoteMutations";
import { useModeNotice } from "./useModeNotice";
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
    hasSaveFailed,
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

  const {
    voteMode,
    setVoteMode: selectMode,
    markAllAvailable: selectAllAvailable,
  } = selection;
  const { modeNotice, showModeNotice, clearModeNotice } = useModeNotice();

  // All available was chosen and its draft is on the way.
  const [isMarkingAllAvailable, setIsMarkingAllAvailable] = useState(false);
  if (isMarkingAllAvailable && hasStagedVoteDraft) {
    setIsMarkingAllAvailable(false);
  }

  const setVoteMode = useCallback(
    (mode: VoteMode) => {
      if (mode === voteMode) return;
      selectMode(mode);
      setIsMarkingAllAvailable(false);
      showModeNotice({ type: "switched", mode });
    },
    [voteMode, selectMode, showModeNotice],
  );

  const markAllAvailable = useCallback(() => {
    selectAllAvailable();
    setIsMarkingAllAvailable(true);
    showModeNotice({ type: "allAvailable", mode: VoteMode.AVAILABLE });
  }, [selectAllAvailable, showModeNotice]);

  return {
    ...selection,
    setVoteMode,
    markAllAvailable,
    isMarkingAllAvailable,
    modeNotice,
    clearModeNotice,
    hasStagedVoteDraft,
    commitFeedback,
    hasSaveFailed,
    commitStagedVotes,
    isCommitting,
  };
}
