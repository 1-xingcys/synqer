"use client";

import { useMemo } from "react";
import { groupVotesBySlot } from "@/lib/event/votesBySlot";
import { Vote } from "@/components/time-grid/types";

interface UseFilteredVotesProps {
  votes: Vote[];
  selectedParticipants: Set<string>;
}

interface UseFilteredVotesResult {
  votesBySlot: Record<string, Vote[]>;
  /** The most voters any slot has, for scaling the heatmap colours. */
  maxVotes: number;
}

/** The selected participants' votes, grouped by slot. */
export function useFilteredVotes({
  votes,
  selectedParticipants,
}: UseFilteredVotesProps): UseFilteredVotesResult {
  const votesBySlot = useMemo(
    () =>
      groupVotesBySlot(
        votes.filter((vote) => selectedParticipants.has(vote.userId)),
      ),
    [votes, selectedParticipants],
  );

  const maxVotes = useMemo(
    () =>
      Math.max(
        0,
        ...Object.values(votesBySlot).map(
          (slotVotes) => new Set(slotVotes.map((vote) => vote.userId)).size,
        ),
      ),
    [votesBySlot],
  );

  return { votesBySlot, maxVotes };
}
