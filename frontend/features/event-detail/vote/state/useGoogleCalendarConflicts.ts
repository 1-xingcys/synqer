"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useGoogleCalendar } from "@/hooks/useGoogleCalendar";
import type { GoogleCalendarEvent } from "@/types/googleCalendar";
import type { TimeSlot } from "@/components/time-grid/types";
import { mapGoogleCalendarEventsToSlots } from "../logic/googleCalendarEvents";

interface UseGoogleCalendarConflictsProps {
  eventId?: string;
  slots: TimeSlot[];
  timeZone: string;
  enabled: boolean;
}

interface UseGoogleCalendarConflictsReturn {
  // State
  googleCalendarStatus: { connected: boolean; googleEmail?: string } | null;
  googleCalendarLoading: boolean;
  googleCalendarEvents: GoogleCalendarEvent[];
  conflictingSlotIds: string[];
  loadingGoogleCalendarEvents: boolean;
  showGoogleCalendar: boolean;

  // Computed
  googleCalendarEventsBySlot: Map<string, GoogleCalendarEvent[]>;

  // Actions
  setShowGoogleCalendar: React.Dispatch<React.SetStateAction<boolean>>;
  connectGoogleCalendar: () => void;
  disconnectGoogleCalendar: () => Promise<void>;
}

/**
 * The Google Calendar connection, the events that conflict with this event, and
 * which slots they cover.
 */
export function useGoogleCalendarConflicts({
  eventId,
  slots,
  timeZone,
  enabled,
}: UseGoogleCalendarConflictsProps): UseGoogleCalendarConflictsReturn {
  const {
    status: googleCalendarStatus,
    loading: googleCalendarLoading,
    connect: connectGoogleCalendar,
    disconnect: disconnectGoogleCalendar,
    getConflictingSlots,
  } = useGoogleCalendar();

  const [googleCalendarEvents, setGoogleCalendarEvents] = useState<
    GoogleCalendarEvent[]
  >([]);
  const [conflictingSlotIds, setConflictingSlotIds] = useState<string[]>([]);
  const [loadingGoogleCalendarEvents, setLoadingGoogleCalendarEvents] =
    useState(false);
  const [showGoogleCalendar, setShowGoogleCalendar] = useState(true);

  // Map calendar events to slots
  const googleCalendarEventsBySlot = useMemo(
    () => mapGoogleCalendarEventsToSlots(googleCalendarEvents, slots, timeZone),
    [googleCalendarEvents, slots, timeZone],
  );

  // Load calendar conflicts
  const loadGoogleCalendarConflicts = useCallback(async () => {
    if (!enabled || !eventId || !googleCalendarStatus?.connected) return;

    setLoadingGoogleCalendarEvents(true);
    try {
      const result = await getConflictingSlots(eventId);
      if (result) {
        setGoogleCalendarEvents(result.calendarEvents);
        setConflictingSlotIds(result.conflictingSlotIds);
      }
    } catch (error) {
      console.error("Failed to load calendar conflicts:", error);
    } finally {
      setLoadingGoogleCalendarEvents(false);
    }
  }, [enabled, eventId, googleCalendarStatus?.connected, getConflictingSlots]);

  // Auto-load calendar conflicts when connected
  useEffect(() => {
    if (enabled && googleCalendarStatus?.connected && eventId) {
      void loadGoogleCalendarConflicts();
    }
  }, [
    enabled,
    googleCalendarStatus?.connected,
    eventId,
    loadGoogleCalendarConflicts,
  ]);

  useEffect(() => {
    if (enabled) return;
    setGoogleCalendarEvents([]);
    setConflictingSlotIds([]);
    setShowGoogleCalendar(false);
  }, [enabled]);

  return {
    // State
    googleCalendarStatus,
    googleCalendarLoading,
    googleCalendarEvents,
    conflictingSlotIds,
    loadingGoogleCalendarEvents,
    showGoogleCalendar: enabled ? showGoogleCalendar : false,

    // Computed
    googleCalendarEventsBySlot,

    // Actions
    setShowGoogleCalendar,
    connectGoogleCalendar,
    disconnectGoogleCalendar,
  };
}
