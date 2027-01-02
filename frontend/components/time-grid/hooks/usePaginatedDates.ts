"use client";

import { useCallback, useMemo, useState } from "react";
import { findPageOfDate } from "../datePages";

interface UsePaginatedDatesProps {
  dates: string[];
  datesPerPage: number;
}

interface UsePaginatedDatesReturn {
  paginatedDates: string[];
  currentPage: number;
  setCurrentPage: (page: number) => void;
}

/**
 * Splits dates into pages. It remembers the first date of the page rather than
 * its number, so turning a phone keeps that date on screen.
 */
export function usePaginatedDates({
  dates,
  datesPerPage,
}: UsePaginatedDatesProps): UsePaginatedDatesReturn {
  const [firstDateIndex, setFirstDateIndex] = useState(0);

  const currentPage = findPageOfDate({
    dateIndex: firstDateIndex,
    dateCount: dates.length,
    datesPerPage,
  });
  const setCurrentPage = useCallback(
    (page: number) => setFirstDateIndex(page * datesPerPage),
    [datesPerPage],
  );

  const paginatedDates = useMemo(() => {
    const startIdx = currentPage * datesPerPage;
    return dates.slice(startIdx, startIdx + datesPerPage);
  }, [dates, currentPage, datesPerPage]);

  return { paginatedDates, currentPage, setCurrentPage };
}
