"use client";

import { useMemo } from "react";
import { useLocale } from "next-intl";
import { GridAxisColumn, TimeSlot } from "../types";
import {
  buildAxisColumns,
  groupSlotsByAxis,
  sortAxisKeys,
} from "../timeGridColumns";

interface UseTimeGridColumnsProps {
  slots: TimeSlot[];
}

interface UseTimeGridColumnsReturn {
  slotsByDate: Record<string, TimeSlot[]>;
  dates: string[];
  columns: GridAxisColumn[];
  timeSlots: TimeSlot[];
}

/**
 * Groups the slots into ordered columns, with the time slots every column shares.
 */
export function useTimeGridColumns({
  slots,
}: UseTimeGridColumnsProps): UseTimeGridColumnsReturn {
  const locale = useLocale();
  const slotsByDate = useMemo(() => groupSlotsByAxis(slots), [slots]);

  const dates = useMemo(
    () => sortAxisKeys(Object.keys(slotsByDate), slotsByDate, locale),
    [locale, slotsByDate],
  );
  const columns = useMemo(
    () => buildAxisColumns(dates, slotsByDate),
    [dates, slotsByDate],
  );

  // Get time slots from first date (all dates have same time slots)
  const timeSlots = useMemo(
    () => (dates.length > 0 ? slotsByDate[dates[0]] : []),
    [dates, slotsByDate],
  );

  return {
    slotsByDate,
    dates,
    columns,
    timeSlots,
  };
}
