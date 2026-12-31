"use client";

import { useCallback, useEffect, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Participant } from "@/lib/event/votes";
import { eventDetailPath } from "@/lib/routing/eventRoutes";
import type { TimeGranularity } from "@/types/event";
import type { ResultsAvailabilityMode } from "../types";
import {
  parseGranularity,
  parseMode,
  parseSelectedParticipants,
  RESULTS_PARAMS,
  SELECTED_ALL,
  serializeSelectedParticipants,
  withDefaultParams,
} from "../logic/resultsUrlParams";

interface UseResultsFiltersProps {
  eventId: string;
  participants: Participant[];
  defaultMode: ResultsAvailabilityMode;
  /** Null when the layout has no slot size to choose. */
  defaultGranularity: TimeGranularity | null;
}

/** What the visitor filters the results by. Lives in the URL, so it can be shared. */
export function useResultsFilters({
  eventId,
  participants,
  defaultMode,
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
  const mode = parseMode(searchParams.get(RESULTS_PARAMS.mode), defaultMode);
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
      [RESULTS_PARAMS.mode]: defaultMode,
      ...(defaultGranularity !== null && {
        [RESULTS_PARAMS.granularity]: String(defaultGranularity),
      }),
    });
    if (params) replaceParams(params);
  }, [
    searchParams,
    replaceParams,
    participantCount,
    defaultMode,
    defaultGranularity,
  ]);

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set(key, value);
      replaceParams(params);
    },
    [searchParams, replaceParams],
  );

  const setSelectedParticipants = useCallback(
    (selected: Set<string>) =>
      setParam(
        RESULTS_PARAMS.selected,
        serializeSelectedParticipants(selected, participantCount),
      ),
    [setParam, participantCount],
  );
  const setMode = useCallback(
    (next: ResultsAvailabilityMode) => setParam(RESULTS_PARAMS.mode, next),
    [setParam],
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
    url.searchParams.set(RESULTS_PARAMS.mode, mode);
    if (granularity !== null) {
      url.searchParams.set(RESULTS_PARAMS.granularity, String(granularity));
    }
    return url.toString();
  }, [eventId, selectedParticipants, participantCount, mode, granularity]);

  return {
    selectedParticipants,
    setSelectedParticipants,
    mode,
    setMode,
    granularity,
    setGranularity,
    getShareableLink,
  };
}
