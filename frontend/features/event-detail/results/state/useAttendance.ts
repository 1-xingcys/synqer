"use client";

import { useCallback, useMemo } from "react";
import type { TimeSlot } from "@/components/time-grid/types";
import type { Participant, Vote } from "@/lib/event/votes";
import type { EventSlotUnit } from "@/types/event";
import { buildAttendance } from "../logic/attendance";
import { splitIntoRuns } from "../logic/slotRuns";

interface UseAttendanceProps {
  slots: TimeSlot[];
  slotUnit: EventSlotUnit;
  votesBySlot: Record<string, Vote[]>;
  participants: Participant[];
}

/** How the participants relate to any set of slots. */
export function useAttendance({
  slots,
  slotUnit,
  votesBySlot,
  participants,
}: UseAttendanceProps) {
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
        participants,
      }),
    [slotById, slotUnit, votesBySlot, participants],
  );

  return { getAttendance };
}
