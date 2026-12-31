"use client";

import { useMemo } from "react";
import { isVotingDeadlineComplete } from "@/lib/event/votingDeadline";
import {
  CreateEventFormData,
  isAllDayForm,
  MAX_CANDIDATE_DATES,
} from "../types";
import { todayInZone } from "@/lib/time";

/** "HH:MM" to minutes since midnight. */
function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export enum ValidationError {
  TitleRequired = "TitleRequired",
  StartTimeAfterEndTime = "StartTimeAfterEndTime",
  DatesRequired = "DatesRequired",
  DateInPast = "DateInPast",
  TooManyDates = "TooManyDates",
  DeadlineRequired = "DeadlineRequired",
  WeekdaysRequired = "WeekdaysRequired",
}

export function getCreateEventValidationErrors(
  formData: CreateEventFormData,
  now: Date = new Date(),
) {
  const errorSet = new Set<ValidationError>();
  const isRecurring = formData.eventType === "RECURRING";

  if (!formData.title.trim()) {
    errorSet.add(ValidationError.TitleRequired);
  }

  if (isRecurring && formData.weekdays.length === 0) {
    errorSet.add(ValidationError.WeekdaysRequired);
  }

  const startMinutes = parseTimeToMinutes(formData.startTime);
  const endMinutes = parseTimeToMinutes(formData.endTime);
  if (!isAllDayForm(formData) && startMinutes >= endMinutes) {
    errorSet.add(ValidationError.StartTimeAfterEndTime);
  }

  if (!isRecurring) {
    if (formData.dates.length === 0) {
      errorSet.add(ValidationError.DatesRequired);
    }
    if (formData.dates.length > MAX_CANDIDATE_DATES) {
      errorSet.add(ValidationError.TooManyDates);
    }
    // Only the calendar day matters: today stays valid after its start time.
    const today = todayInZone(formData.timeZone, now);
    if (formData.dates.some((day) => day < today)) {
      errorSet.add(ValidationError.DateInPast);
    }
  }

  if (
    !isVotingDeadlineComplete({
      enabled: formData.votingDeadlineEnabled,
      date: formData.votingDeadline,
      time: formData.votingDeadlineTime,
    })
  ) {
    errorSet.add(ValidationError.DeadlineRequired);
  }

  return errorSet;
}

function isSameStringArray(first: string[], second: string[]) {
  return (
    first.length === second.length &&
    first.every((value, index) => value === second[index])
  );
}

function isSameVotingDeadlineState(
  current: CreateEventFormData,
  initial: CreateEventFormData,
) {
  if (current.votingDeadlineEnabled !== initial.votingDeadlineEnabled) {
    return false;
  }

  if (!current.votingDeadlineEnabled) {
    return true;
  }

  return (
    current.votingDeadline === initial.votingDeadline &&
    current.votingDeadlineTime === initial.votingDeadlineTime
  );
}

export function hasCreateEventUnsavedChanges(
  formData: CreateEventFormData,
  initialFormData: CreateEventFormData,
) {
  return (
    formData.eventType !== initialFormData.eventType ||
    formData.title !== initialFormData.title ||
    formData.description !== initialFormData.description ||
    !isSameStringArray(formData.dates, initialFormData.dates) ||
    !isSameStringArray(formData.weekdays, initialFormData.weekdays) ||
    formData.slotUnit !== initialFormData.slotUnit ||
    formData.startTime !== initialFormData.startTime ||
    formData.endTime !== initialFormData.endTime ||
    formData.timeZone !== initialFormData.timeZone ||
    formData.defaultGranularityMin !== initialFormData.defaultGranularityMin ||
    formData.defaultVoteMode !== initialFormData.defaultVoteMode ||
    formData.shareVoteToChat !== initialFormData.shareVoteToChat ||
    !isSameVotingDeadlineState(formData, initialFormData) ||
    formData.lineGroupId !== initialFormData.lineGroupId ||
    !isSameStringArray(
      formData.selectedLineUserIds,
      initialFormData.selectedLineUserIds,
    )
  );
}

export function useFormValidation(
  formData: CreateEventFormData,
  initialFormData: CreateEventFormData,
  validationRevision = 0,
) {
  const errors = useMemo(() => {
    // Re-run validation when submit explicitly requests a fresh "now" check.
    void validationRevision;
    return getCreateEventValidationErrors(formData);
  }, [formData, validationRevision]);

  const hasUnsavedChanges = useMemo(
    () => hasCreateEventUnsavedChanges(formData, initialFormData),
    [formData, initialFormData],
  );

  return {
    errors,
    hasUnsavedChanges,
  };
}
