"use client";

import { useCallback } from "react";
import type { CalendarDay } from "@/lib/time";
import { CreateEventFormData } from "../types";
import { withSyncedVotingDeadline } from "./proposedDeadline";
import type { EventType } from "@/types/event";

export function useDateTimeFields(
  setFormData: React.Dispatch<React.SetStateAction<CreateEventFormData>>,
) {
  const handleEventTypeChange = useCallback(
    (eventType: EventType) => {
      // One-time and recurring events propose different deadlines, so the
      // proposal has to be recomputed when the type flips.
      setFormData((prev) => withSyncedVotingDeadline({ ...prev, eventType }));
    },
    [setFormData],
  );

  const handleVotingDeadlineEnabledChange = useCallback(
    (enabled: boolean) => {
      // Keep the picked/proposed values while disabled — the payload ignores
      // them (see useFormActions) and re-ticking the box would otherwise drop
      // the host back onto two empty fields and a validation error.
      setFormData((prev) => ({ ...prev, votingDeadlineEnabled: enabled }));
    },
    [setFormData],
  );

  const handleDatesChange = useCallback(
    (update: (dates: CalendarDay[]) => CalendarDay[]) => {
      setFormData((prev) =>
        withSyncedVotingDeadline({ ...prev, dates: update(prev.dates) }),
      );
    },
    [setFormData],
  );

  const handleAllDayChange = useCallback(
    (allDay: boolean) => {
      setFormData((prev) =>
        withSyncedVotingDeadline({
          ...prev,
          slotUnit: allDay ? "DAY" : "TIME",
        }),
      );
    },
    [setFormData],
  );

  const handleStartTimeChange = useCallback(
    (value: string) => {
      setFormData((prev) =>
        withSyncedVotingDeadline({ ...prev, startTime: value }),
      );
    },
    [setFormData],
  );

  const handleEndTimeChange = useCallback(
    (value: string) => {
      setFormData((prev) =>
        withSyncedVotingDeadline({ ...prev, endTime: value }),
      );
    },
    [setFormData],
  );

  const handleTimeZoneChange = useCallback(
    (value: string) => {
      setFormData((prev) =>
        withSyncedVotingDeadline({ ...prev, timeZone: value }),
      );
    },
    [setFormData],
  );

  // Editing either deadline field by hand stops it from tracking the schedule.
  const handleVotingDeadlineDateChange = useCallback(
    (day: CalendarDay | null) => {
      setFormData((prev) => ({
        ...prev,
        votingDeadline: day,
        votingDeadlineTouched: true,
      }));
    },
    [setFormData],
  );

  const handleVotingDeadlineTimeChange = useCallback(
    (value: string) => {
      setFormData((prev) => ({
        ...prev,
        votingDeadlineTime: value,
        votingDeadlineTouched: true,
      }));
    },
    [setFormData],
  );

  return {
    handleEventTypeChange,
    handleDatesChange,
    handleAllDayChange,
    handleStartTimeChange,
    handleEndTimeChange,
    handleTimeZoneChange,
    handleVotingDeadlineEnabledChange,
    handleVotingDeadlineDateChange,
    handleVotingDeadlineTimeChange,
  };
}
