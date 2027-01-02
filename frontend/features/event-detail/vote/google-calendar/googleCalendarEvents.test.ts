import { describe, expect, it } from "@jest/globals";
import type { TimeSlot } from "@/components/time-grid/types";
import type { GoogleCalendarEvent } from "@/types/googleCalendar";
import { mapGoogleCalendarEventsToSlots } from "./googleCalendarEvents";

describe("mapGoogleCalendarEventsToSlots", () => {
  // Slot wall-clock 00:00-01:00 on 2026-07-04.
  const dateSlots: TimeSlot[] = [
    {
      id: "slot-1",
      axisType: "DATE",
      axisDate: "2026-07-04T00:00:00.000Z",
      axisWeekday: null,
      startMinute: 0,
      endMinute: 60,
      index: 0,
    },
  ];

  // Real instant that overlaps the slot ONLY when the slot is resolved in
  // Asia/Tokyo (UTC+9): 2026-07-04 00:00-01:00 Tokyo = 2026-07-03T15:00Z-16:00Z.
  // In the test runner's local zone or UTC the slot lands on a different
  // instant, so this event would NOT overlap under the old browser-local math.
  const tokyoOverlapEvent: GoogleCalendarEvent = {
    id: "cal-1",
    summary: "Busy",
    startTime: "2026-07-03T15:30:00.000Z",
    endTime: "2026-07-03T15:45:00.000Z",
    isAllDay: false,
  };

  it("resolves slot wall-clock via event.timeZone before overlap check", () => {
    const map = mapGoogleCalendarEventsToSlots(
      [tokyoOverlapEvent],
      dateSlots,
      "Asia/Tokyo",
    );

    expect(map.get("slot-1")).toEqual([tokyoOverlapEvent]);
  });

  it("does not map events that fall outside the slot in the event time zone", () => {
    // 2026-07-04 00:00-01:00 Tokyo = 15:00Z-16:00Z; this event is at 16:30Z.
    const outsideEvent: GoogleCalendarEvent = {
      id: "cal-2",
      summary: "Later",
      startTime: "2026-07-03T16:30:00.000Z",
      endTime: "2026-07-03T16:45:00.000Z",
      isAllDay: false,
    };

    const map = mapGoogleCalendarEventsToSlots(
      [outsideEvent],
      dateSlots,
      "Asia/Tokyo",
    );

    expect(map.has("slot-1")).toBe(false);
  });
});
