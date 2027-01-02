"use client";

import { useCallback, useMemo } from "react";
import type { TimeSlot } from "@/components/time-grid/types";
import type { Participant, Vote } from "@/lib/event/votes";
import type { EventSlotUnit } from "@/types/event";
import type { ResultsAvailabilityMode } from "../types";
import { buildAttendance } from "../logic/attendance";
import { countAvailable } from "../logic/countAvailable";
import { splitIntoRuns } from "../logic/slotRuns";

interface UseSlotAvailabilityProps {
  slots: TimeSlot[];
  slotUnit: EventSlotUnit;
  votesBySlot: Record<string, Vote[]>;
  participants: Participant[];
  selectedParticipants: Set<string>;
}

/** Who can and cannot make a set of slots, among the selected participants. */
export function useSlotAvailability({
  slots,
  slotUnit,
  votesBySlot,
  participants,
  selectedParticipants,
}: UseSlotAvailabilityProps) {
  const selected = useMemo(
    () => participants.filter((p) => selectedParticipants.has(p.userId)),
    [participants, selectedParticipants],
  );
  const votedCount = useMemo(
    () => selected.filter((p) => p.hasVoted).length,
    [selected],
  );

  const slotById = useMemo(
    () => new Map(slots.map((slot) => [slot.id, slot])),
    [slots],
  );
  const getAttendance = useCallback(
    (slotIds: string[]) =>
      buildAttendance({
        runs: splitIntoRuns(
          slotIds.flatMap((id) => slotById.get(id) ?? []),
          slotUnit,
        ),
        votesBySlot,
        participants: selected,
      }),
    [slotById, slotUnit, votesBySlot, selected],
  );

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

  return { getAttendance, getCount, votedCount };
}
