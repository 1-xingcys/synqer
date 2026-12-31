import type { operations } from "@/generated/openapi";
import { toVoteModeDto } from "@/lib/event/eventPreference";
import { calendarDayToWallClock } from "@/lib/time";
import type { CreateEventFormData } from "../types";
import { isAllDayForm } from "../types";

export type CreateEventRequest =
  operations["EventCoreController_create"]["requestBody"]["content"]["application/json"];

export function toCreateEventRequest(
  formData: CreateEventFormData,
): CreateEventRequest {
  const isRecurring = formData.eventType === "RECURRING";
  const { votingDeadlineEnabled, votingDeadline, votingDeadlineTime } =
    formData;

  return {
    type: formData.eventType,
    title: formData.title,
    description: formData.description || undefined,
    dates: isRecurring ? undefined : formData.dates,
    weekdays:
      isRecurring && formData.weekdays.length > 0
        ? formData.weekdays
        : undefined,
    ...(isAllDayForm(formData)
      ? { slotUnit: "DAY" }
      : {
          slotUnit: "TIME",
          startTime: formData.startTime,
          endTime: formData.endTime,
          slotDurationMin: 15,
        }),
    timeZone: formData.timeZone,
    defaultGranularityMin: formData.defaultGranularityMin,
    defaultVoteMode: toVoteModeDto(formData.defaultVoteMode),
    shareVoteToChat: formData.shareVoteToChat,
    votingDeadline:
      votingDeadlineEnabled && votingDeadline && votingDeadlineTime
        ? calendarDayToWallClock(votingDeadline, votingDeadlineTime)
        : undefined,
    lineGroupId: formData.lineGroupId || undefined,
    expectedLineUserIds:
      formData.selectedLineUserIds.length > 0
        ? formData.selectedLineUserIds
        : undefined,
  };
}
