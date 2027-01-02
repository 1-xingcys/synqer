interface DatePageInput {
  /** The date to keep on screen, by its place among all dates. */
  dateIndex: number;
  dateCount: number;
  datesPerPage: number;
}

/** The page that holds a date, or the last page if that date is gone. */
export function findPageOfDate({
  dateIndex,
  dateCount,
  datesPerPage,
}: DatePageInput): number {
  const lastDateIndex = Math.max(0, dateCount - 1);
  return Math.floor(Math.min(dateIndex, lastDateIndex) / datesPerPage);
}
