"use client";

import { useCallback, useMemo } from "react";
import type { TimeSlot } from "@/components/time-grid/types";
import type { Participant, Vote } from "@/lib/event/votes";
import type { EventSlotUnit } from "@/types/event";
import type { ResultsAvailabilityMode } from "../types";
import { countAvailable } from "../logic/countAvailable";
import { isMissingRequired } from "../logic/isMissingRequired";
import { useAttendance } from "./useAttendance";

interface UseSlotAvailabilityProps {
  slots: TimeSlot[];
  slotUnit: EventSlotUnit;
  votesBySlot: Record<string, Vote[]>;
  participants: Participant[];
  selectedParticipants: ReadonlySet<string>;
  requiredParticipants: ReadonlySet<string>;
}

/** Who can and cannot make a set of slots, among the selected participants. */
export function useSlotAvailability({
  slots,
  slotUnit,
  votesBySlot,
  participants,
  selectedParticipants,
  requiredParticipants,
}: UseSlotAvailabilityProps) {
  const selected = useMemo(
    () => participants.filter((p) => selectedParticipants.has(p.userId)),
    [participants, selectedParticipants],
  );
  const votedCount = useMemo(
    () => selected.filter((p) => p.hasVoted).length,
    [selected],
  );

  const { getAttendance } = useAttendance({
    slots,
    slotUnit,
    votesBySlot,
    participants: selected,
  });

  const getCount = useCallback(
    (slotIds: string[], mode: ResultsAvailabilityMode) => {
      const available = countAvailable(
        slotIds,
        votesBySlot,
        selectedParticipants,
      );
      return mode === "available"
        ? available
        : Math.max(0, votedCount - available);
    },
    [votesBySlot, selectedParticipants, votedCount],
  );

  const isMissing = useCallback(
    (slotIds: string[]) =>
      isMissingRequired(slotIds, votesBySlot, requiredParticipants),
    [votesBySlot, requiredParticipants],
  );

  return { getAttendance, getCount, isMissingRequired: isMissing, votedCount };
}
