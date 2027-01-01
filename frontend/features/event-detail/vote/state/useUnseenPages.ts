"use client";

import { useState } from "react";
import { hasUnseenPagesAhead } from "../logic/unseenPages";

interface UseUnseenPagesProps {
  dates: string[];
  datesPerPage: number;
  currentPage: number;
  paginatedDates: string[];
  hasVoted: boolean;
  hasSelection: (date: string) => boolean;
}

/**
 * Reminds a first-time voter of later pages they have not looked at. It pulses
 * once the current page has a selection, as they may be ready to move on.
 */
export function useUnseenPages({
  dates,
  datesPerPage,
  currentPage,
  paginatedDates,
  hasVoted,
  hasSelection,
}: UseUnseenPagesProps): "steady" | "pulsing" | undefined {
  // Recorded as shown, since a resize changes the page as well.
  const [seenDates, setSeenDates] = useState<ReadonlySet<string>>(new Set());
  if (paginatedDates.some((date) => !seenDates.has(date))) {
    setSeenDates(new Set([...seenDates, ...paginatedDates]));
  }

  const isUnseenAhead = hasUnseenPagesAhead({
    dates,
    datesPerPage,
    currentPage,
    seenDates,
    hasSelection,
  });
  if (hasVoted || !isUnseenAhead) return undefined;
  return paginatedDates.some(hasSelection) ? "pulsing" : "steady";
}
