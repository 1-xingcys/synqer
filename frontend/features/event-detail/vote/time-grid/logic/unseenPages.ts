interface UnseenPagesAheadInput {
  dates: string[];
  datesPerPage: number;
  currentPage: number;
  /** Dates that have been on screen. */
  seenDates: ReadonlySet<string>;
  /** Dates with an answer already, such as from selecting everything. */
  hasSelection: (date: string) => boolean;
}

/** Whether a later page has a date that was neither seen nor answered. */
export function hasUnseenPagesAhead({
  dates,
  datesPerPage,
  currentPage,
  seenDates,
  hasSelection,
}: UnseenPagesAheadInput): boolean {
  return dates
    .slice((currentPage + 1) * datesPerPage)
    .some((date) => !seenDates.has(date) && !hasSelection(date));
}
