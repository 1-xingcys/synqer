import { getCellKey } from "./slotCellData";
import type { GoogleCalendarEvent } from "@/types/googleCalendar";
import type { MergedTimeRow, TimeSlot } from "@/components/time-grid/types";

export interface BuildGoogleCalendarCellsInput {
  mergedTimeRows: MergedTimeRow[];
  paginatedDates: string[];
  slotsByDate: Record<string, TimeSlot[]>;
  googleCalendarEventsBySlot: Map<string, GoogleCalendarEvent[]>;
}

/** The Google Calendar events a merged cell draws. */
export interface GoogleCalendarCell {
  events: GoogleCalendarEvent[];
  eventSpanById: Map<string, number>;
}

const EMPTY_EVENTS: GoogleCalendarEvent[] = [];
const EMPTY_SPAN_MAP = new Map<string, number>();
export const EMPTY_GOOGLE_CALENDAR_CELL: GoogleCalendarCell = {
  events: EMPTY_EVENTS,
  eventSpanById: EMPTY_SPAN_MAP,
};

function buildCellsOfDate({
  dateKey,
  mergedTimeRows,
  slotsByDate,
  googleCalendarEventsBySlot,
}: {
  dateKey: string;
  mergedTimeRows: MergedTimeRow[];
  slotsByDate: Record<string, TimeSlot[]>;
  googleCalendarEventsBySlot: Map<string, GoogleCalendarEvent[]>;
}): Map<string, GoogleCalendarCell> {
  const eventRowsById = new Map<string, number[]>();
  const rowEventsMap = new Map<number, GoogleCalendarEvent[]>();

  for (let rowIndex = 0; rowIndex < mergedTimeRows.length; rowIndex++) {
    const row = mergedTimeRows[rowIndex];
    const uniqueEventMap = new Map<string, GoogleCalendarEvent>();

    for (const slotIdx of row.slotIndices) {
      const slotId = slotsByDate[dateKey]?.[slotIdx]?.id;
      if (!slotId) continue;

      const events = googleCalendarEventsBySlot.get(slotId) || EMPTY_EVENTS;
      for (const event of events) {
        if (!uniqueEventMap.has(event.id)) {
          uniqueEventMap.set(event.id, event);
        }
      }
    }

    const eventsInRow = Array.from(uniqueEventMap.values());
    rowEventsMap.set(rowIndex, eventsInRow);

    for (const event of eventsInRow) {
      const rows = eventRowsById.get(event.id);
      if (rows) {
        rows.push(rowIndex);
      } else {
        eventRowsById.set(event.id, [rowIndex]);
      }
    }
  }

  const startSpanMapByRow = new Map<number, Map<string, number>>();
  for (const [eventId, rows] of eventRowsById) {
    let runStartIndex = 0;

    for (let i = 1; i <= rows.length; i++) {
      const isRunEnded = i === rows.length || rows[i] !== rows[i - 1] + 1;
      if (!isRunEnded) continue;

      const startRow = rows[runStartIndex];
      const endRow = rows[i - 1];
      const span = endRow - startRow + 1;

      const rowSpanMap = startSpanMapByRow.get(startRow);
      if (rowSpanMap) {
        rowSpanMap.set(eventId, span);
      } else {
        startSpanMapByRow.set(startRow, new Map([[eventId, span]]));
      }

      runStartIndex = i;
    }
  }

  const result = new Map<string, GoogleCalendarCell>();
  for (let rowIndex = 0; rowIndex < mergedTimeRows.length; rowIndex++) {
    result.set(getCellKey(rowIndex, dateKey), {
      events: rowEventsMap.get(rowIndex) || EMPTY_EVENTS,
      eventSpanById: startSpanMapByRow.get(rowIndex) || EMPTY_SPAN_MAP,
    });
  }

  return result;
}

export function buildGoogleCalendarCells(
  params: BuildGoogleCalendarCellsInput,
) {
  const {
    mergedTimeRows,
    paginatedDates,
    slotsByDate,
    googleCalendarEventsBySlot,
  } = params;
  const result = new Map<string, GoogleCalendarCell>();

  for (const dateKey of paginatedDates) {
    const dateCells = buildCellsOfDate({
      dateKey,
      mergedTimeRows,
      slotsByDate,
      googleCalendarEventsBySlot,
    });

    for (const [cellKey, cell] of dateCells) {
      result.set(cellKey, cell);
    }
  }

  return result;
}
