import type { TimeSlot } from "@/components/time-grid/types";
import { axisDateToCalendarDay, calendarDayMinuteToInstant } from "@/lib/time";
import type { GoogleCalendarEvent } from "@/types/googleCalendar";

// Map Google Calendar events to slots
export const mapGoogleCalendarEventsToSlots = (
  googleCalendarEvents: GoogleCalendarEvent[],
  slots: TimeSlot[],
  timeZone: string,
): Map<string, GoogleCalendarEvent[]> => {
  if (!googleCalendarEvents.length || !slots.length)
    return new Map<string, GoogleCalendarEvent[]>();

  const eventMap = new Map<string, GoogleCalendarEvent[]>();

  for (const slot of slots) {
    if (slot.axisType !== "DATE") {
      continue;
    }

    const day = axisDateToCalendarDay(slot.axisDate);
    if (!day) {
      continue;
    }

    // Resolve the slot against the event's time zone, mirroring the backend
    // conflict check so the overlay lines up with the highlighted conflict
    // slots. The browser's local zone would skew the mapping whenever it
    // differs (e.g. a Tokyo event viewed from a Taipei browser).
    const slotStart = calendarDayMinuteToInstant(
      day,
      slot.startMinute,
      timeZone,
    );
    const slotEnd = calendarDayMinuteToInstant(day, slot.endMinute, timeZone);

    const overlappingEvents: GoogleCalendarEvent[] = [];

    for (const event of googleCalendarEvents) {
      const eventStart = new Date(event.startTime);
      const eventEnd = new Date(event.endTime);

      // Check for overlap
      if (slotStart < eventEnd && slotEnd > eventStart) {
        overlappingEvents.push(event);
      }
    }

    if (overlappingEvents.length > 0) {
      eventMap.set(slot.id, overlappingEvents);
    }
  }

  return eventMap;
};

// Format a Google Calendar event time
export const formatGoogleCalendarEventTime = (
  event: GoogleCalendarEvent,
  allDayText: string,
): string => {
  if (event.isAllDay) {
    return allDayText;
  }
  const start = new Date(event.startTime);
  const end = new Date(event.endTime);
  const formatTimeFromDate = (d: Date) =>
    `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
  return `${formatTimeFromDate(start)} - ${formatTimeFromDate(end)}`;
};
