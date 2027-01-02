"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Participant } from "@/lib/event/votes";
import { eventDetailPath } from "@/lib/routing/eventRoutes";
import type { TimeGranularity } from "@/types/event";
import type { ResultsAvailabilityMode } from "../types";
import type { ParticipantFilterValue } from "../logic/participantFilter";
import {
  parseGranularity,
  parseSelectedParticipants,
  RESULTS_PARAMS,
  SELECTED_ALL,
  serializeSelectedParticipants,
  withDefaultParams,
} from "../logic/resultsUrlParams";

interface UseResultsFiltersProps {
  eventId: string;
  participants: Participant[];
  /** Null when the layout has no slot size to choose. */
  defaultGranularity: TimeGranularity | null;
}

/**
 * What the visitor filters the results by. Lives in the URL, so it can be
 * shared, except for the mode, as everyone starts on who can come, and for who
 * has to be there, as that is not for everyone to read.
 */
export function useResultsFilters({
  eventId,
  participants,
  defaultGranularity,
}: UseResultsFiltersProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const participantCount = participants.length;

  const selectedParticipants = useMemo(
    () =>
      parseSelectedParticipants(
        searchParams.get(RESULTS_PARAMS.selected),
        participants.map((p) => p.userId),
      ),
    [searchParams, participants],
  );
  const [required, setRequired] = useState<ReadonlySet<string>>(new Set());
  // The URL can drop someone from the selection on its own.
  const participantFilter = useMemo<ParticipantFilterValue>(
    () => ({
      selected: selectedParticipants,
      required: new Set(
        [...required].filter((id) => selectedParticipants.has(id)),
      ),
    }),
    [selectedParticipants, required],
  );
  const [mode, setMode] = useState<ResultsAvailabilityMode>("available");
  const granularity =
    defaultGranularity === null
      ? null
      : parseGranularity(
          searchParams.get(RESULTS_PARAMS.granularity),
          defaultGranularity,
        );

  const replaceParams = useCallback(
    (params: URLSearchParams) =>
      router.replace(`${pathname}?${params.toString()}`, { scroll: false }),
    [pathname, router],
  );

  useEffect(() => {
    const params = withDefaultParams(searchParams, {
      ...(participantCount > 0 && { [RESULTS_PARAMS.selected]: SELECTED_ALL }),
      ...(defaultGranularity !== null && {
        [RESULTS_PARAMS.granularity]: String(defaultGranularity),
      }),
    });
    if (params) replaceParams(params);
  }, [searchParams, replaceParams, participantCount, defaultGranularity]);

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set(key, value);
      replaceParams(params);
    },
    [searchParams, replaceParams],
  );

  const setParticipantFilter = useCallback(
    ({ selected, required }: ParticipantFilterValue) => {
      setRequired(required);
      setParam(
        RESULTS_PARAMS.selected,
        serializeSelectedParticipants(selected, participantCount),
      );
    },
    [setParam, participantCount],
  );
  const setGranularity = useCallback(
    (next: TimeGranularity) =>
      setParam(RESULTS_PARAMS.granularity, String(next)),
    [setParam],
  );

  /** A link that opens the results filtered the way they are now. */
  const getShareableLink = useCallback((): string => {
    const url = new URL(
      eventDetailPath(eventId, "results"),
      window.location.origin,
    );
    url.searchParams.set(
      RESULTS_PARAMS.selected,
      serializeSelectedParticipants(selectedParticipants, participantCount),
    );
    if (granularity !== null) {
      url.searchParams.set(RESULTS_PARAMS.granularity, String(granularity));
    }
    return url.toString();
  }, [eventId, selectedParticipants, participantCount, granularity]);

  return {
    participantFilter,
    setParticipantFilter,
    mode,
    setMode,
    granularity,
    setGranularity,
    getShareableLink,
  };
}
