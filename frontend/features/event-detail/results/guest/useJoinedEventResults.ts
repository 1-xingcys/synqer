"use client";

import { useMemo } from "react";
import { useEventDetail } from "@/hooks/useEventDetail";
import {
  guestResultsParticipants,
  votesWithPictures,
} from "../logic/resultsPeople";

export function useJoinedEventResults(eventId: string) {
  const { data, isLoading, error } = useEventDetail(eventId);

  const participantsWithAvatars = useMemo(
    () => guestResultsParticipants(data?.expectedParticipants ?? []),
    [data],
  );
  const votesWithAvatars = useMemo(
    () => votesWithPictures(data?.votes ?? [], participantsWithAvatars),
    [data, participantsWithAvatars],
  );
  const committedSlotIds = useMemo(
    () => new Set(data?.event.confirmedSlotIds ?? []),
    [data],
  );

  return {
    data,
    isLoading,
    error,
    participantsWithAvatars,
    votesWithAvatars,
    committedSlotIds,
  };
}
