"use client";

import { useState } from "react";
import { findUnseenPage } from "../logic/unseenPages";

interface UseUnseenPageProps {
  dates: string[];
  datesPerPage: number;
  currentPage: number;
  paginatedDates: string[];
  hasVoted: boolean;
  hasSelection: (date: string) => boolean;
}

/** Finds the page a first-time voter has yet to look at. */
export function useUnseenPage({
  dates,
  datesPerPage,
  currentPage,
  paginatedDates,
  hasVoted,
  hasSelection,
}: UseUnseenPageProps): number | null {
  // Recorded as shown, since a resize changes the page as well.
  const [seenDates, setSeenDates] = useState<ReadonlySet<string>>(new Set());
  if (paginatedDates.some((date) => !seenDates.has(date))) {
    setSeenDates(new Set([...seenDates, ...paginatedDates]));
  }

  if (hasVoted) return null;
  return findUnseenPage({
    dates,
    datesPerPage,
    currentPage,
    seenDates,
    hasSelection,
  });
}
