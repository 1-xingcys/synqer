"use client";

import { useCallback, useMemo } from "react";
import type { Participant, Vote } from "@/components/time-grid/types";
import type { ResultsAvailabilityMode } from "../types";
import { votesCoveringAll } from "../logic/votesCoveringAll";

interface UseSlotAvailabilityProps {
  votesBySlot: Record<string, Vote[]>;
  participants: Participant[];
  selectedParticipants: Set<string>;
}

/** Who can and cannot make a set of slots, among the selected participants. */
export function useSlotAvailability({
  votesBySlot,
  participants,
  selectedParticipants,
}: UseSlotAvailabilityProps) {
  const selected = useMemo(
    () => participants.filter((p) => selectedParticipants.has(p.userId)),
    [participants, selectedParticipants],
  );
  const notVotedParticipants = useMemo(
    () => selected.filter((p) => !p.hasVoted),
    [selected],
  );
  const votedCount = selected.length - notVotedParticipants.length;

  const getAvailableVotes = useCallback(
    (slotIds: string[]) =>
      votesCoveringAll(slotIds, votesBySlot, selectedParticipants),
    [votesBySlot, selectedParticipants],
  );

  const getUnavailableParticipants = useCallback(
    (slotIds: string[]) => {
      const available = new Set(
        getAvailableVotes(slotIds).map((vote) => vote.userId),
      );
      return selected.filter((p) => p.hasVoted && !available.has(p.userId));
    },
    [getAvailableVotes, selected],
  );

  const getCount = useCallback(
    (slotIds: string[], mode: ResultsAvailabilityMode) => {
      const available = getAvailableVotes(slotIds).length;
      return mode === "available"
        ? available
        : Math.max(0, votedCount - available);
    },
    [getAvailableVotes, votedCount],
  );

  return {
    getAvailableVotes,
    getUnavailableParticipants,
    getCount,
    notVotedParticipants,
    votedCount,
  };
}
