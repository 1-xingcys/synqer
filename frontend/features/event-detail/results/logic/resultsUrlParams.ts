import type { TimeGranularity } from "@/types/event";
import type { ResultsAvailabilityMode } from "../types";

export const RESULTS_PARAMS = {
  selected: "selected",
  mode: "mode",
  granularity: "granularity",
} as const;

export const SELECTED_ALL = "all";

/** How many can come is the first thing to know, whichever way people vote. */
export const DEFAULT_RESULTS_MODE: ResultsAvailabilityMode = "available";

/** Unknown ids are dropped, so an old link still opens. */
export function parseSelectedParticipants(
  value: string | null,
  participantIds: string[],
): Set<string> {
  if (value === null || value === SELECTED_ALL) return new Set(participantIds);

  const validIds = new Set(participantIds);
  return new Set(value.split(",").filter((id) => validIds.has(id)));
}

export function serializeSelectedParticipants(
  selected: Set<string>,
  participantCount: number,
): string {
  if (selected.size === participantCount) return SELECTED_ALL;
  return Array.from(selected).sort().join(",");
}

export function parseMode(value: string | null): ResultsAvailabilityMode {
  return value === "available" || value === "unavailable"
    ? value
    : DEFAULT_RESULTS_MODE;
}

export function parseGranularity(
  value: string | null,
  fallback: TimeGranularity,
): TimeGranularity {
  if (value === "15") return 15;
  if (value === "30") return 30;
  if (value === "60") return 60;
  return fallback;
}

/** The params with the missing ones filled in, or null when none is missing. */
export function withDefaultParams(
  current: URLSearchParams,
  defaults: Record<string, string>,
): URLSearchParams | null {
  const missing = Object.entries(defaults).filter(
    ([key]) => current.get(key) === null,
  );
  if (missing.length === 0) return null;

  const params = new URLSearchParams(current.toString());
  for (const [key, value] of missing) params.set(key, value);
  return params;
}
