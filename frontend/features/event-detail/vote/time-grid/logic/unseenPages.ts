interface FindUnseenPageInput {
  dates: string[];
  datesPerPage: number;
  currentPage: number;
  /** Dates that have been on screen. */
  seenDates: ReadonlySet<string>;
  /** Dates with an answer already, such as from selecting everything. */
  hasSelection: (date: string) => boolean;
}

/**
 * The page to show next, as it has a date that was neither seen nor answered:
 * the nearest one ahead, or else the first one skipped.
 */
export function findUnseenPage({
  dates,
  datesPerPage,
  currentPage,
  seenDates,
  hasSelection,
}: FindUnseenPageInput): number | null {
  const unseenPages = dates.flatMap((date, index) =>
    seenDates.has(date) || hasSelection(date)
      ? []
      : [Math.floor(index / datesPerPage)],
  );
  return (
    unseenPages.find((page) => page > currentPage) ?? unseenPages[0] ?? null
  );
}
