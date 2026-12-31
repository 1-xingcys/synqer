"use client";

import { useMemo } from "react";
import type { HostedEventDetailData } from "@/hooks/useHostedEventDetail";
import {
  hostResultsParticipants,
  votesWithPictures,
} from "../../logic/resultsPeople";

export function useParticipantsData(data: HostedEventDetailData | null) {
  const participantsWithAvatars = useMemo(
    () => hostResultsParticipants(data?.expectedParticipants ?? []),
    [data],
  );
  const votesWithAvatars = useMemo(
    () => votesWithPictures(data?.votes ?? [], participantsWithAvatars),
    [data, participantsWithAvatars],
  );

  return { participantsWithAvatars, votesWithAvatars };
}
