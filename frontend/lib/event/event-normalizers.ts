import type { operations } from "@/generated/openapi";
import { wallClockToCalendarDay, type CalendarDay } from "@/lib/time";
import { wallClock, type WallClock } from "@/lib/time";
import {
  ConfirmedSelection,
  EventCapabilities,
  EventSchedule,
  EventSlotUnit,
  EventType,
  Weekday,
} from "@/types/event";

type EventDetailResponse =
  operations["EventCoreController_findOne"]["responses"][200]["content"]["application/json"];
type HostedEventDetailResponse =
  operations["EventCoreController_findOneHosted"]["responses"][200]["content"]["application/json"];
type EventPublicInfoResponse =
  operations["EventCoreController_getEventPublicInfo"]["responses"][200]["content"]["application/json"];
type MyEventsResponse =
  operations["EventCoreController_findMyInvolvedEvents"]["responses"][200]["content"]["application/json"];

type EventLike = {
  type: EventType;
  capabilities: EventCapabilities;
  schedule: {
    kind: EventType;
    slotUnit?: EventSlotUnit;
    dates?: string[];
    startDate?: string;
    endDate?: string;
    weekdays?: Weekday[];
    startMinuteOfDay?: number;
    endMinuteOfDay?: number;
    slotDurationMin?: number;
  };
};

/**
 * Re-type the response fields that carry naive wall-clock values. The generated
 * DTOs say `string` because the wire format is a date-time, but these hold
 * their digits in the UTC fields — reading one as a real instant shifts it by
 * the viewer's offset.
 *
 * Doing it here keeps a single choke point: every read path reaches these
 * fields through `normalizeEventLike`, so no downstream reader has to restate
 * the shape (or forget to).
 *
 * Each clause is conditional because not every `EventLike` response carries
 * every field.
 */
type WithNaiveTimes<T> = Omit<T, "votingDeadline" | "confirmedSelections"> &
  ("votingDeadline" extends keyof T
    ? { votingDeadline: WallClock | null }
    : object) &
  ("confirmedSelections" extends keyof T
    ? { confirmedSelections: ConfirmedSelection[] }
    : object);

export type NormalizedEventLike<T extends EventLike> = WithNaiveTimes<
  Omit<T, "type" | "schedule">
> & {
  type: EventType;
  schedule: EventSchedule;
};

/**
 * Candidate days arrive as naive UTC-midnight timestamps
 * ("2026-07-30T00:00:00.000Z"). Convert them to calendar days here, at the one
 * place every response passes through, so no downstream reader has to decide
 * whether that string is an instant or a day — the ambiguity that repeatedly
 * shifted these dates onto the wrong day.
 */
function toCandidateDay(value: string): CalendarDay {
  return wallClockToCalendarDay(new Date(value));
}

function requireField<T>(
  value: T | null | undefined,
  fieldName: string,
  eventType: EventType,
): T {
  if (value === null || value === undefined) {
    throw new Error(
      `Missing required schedule field "${fieldName}" for ${eventType} event`,
    );
  }

  return value;
}

function buildSchedule(event: EventLike): EventSchedule {
  // A backend older than all-day events omits the unit.
  const slotUnit = event.schedule.slotUnit ?? "TIME";

  if (event.schedule.kind === "RECURRING") {
    return {
      kind: "RECURRING",
      slotUnit,
      weekdays: requireField(
        event.schedule.weekdays,
        "weekdays",
        event.schedule.kind,
      ),
      startMinuteOfDay: requireField(
        event.schedule.startMinuteOfDay,
        "startMinuteOfDay",
        event.schedule.kind,
      ),
      endMinuteOfDay: requireField(
        event.schedule.endMinuteOfDay,
        "endMinuteOfDay",
        event.schedule.kind,
      ),
      slotDurationMin: requireField(
        event.schedule.slotDurationMin,
        "slotDurationMin",
        event.schedule.kind,
      ),
    };
  }

  return {
    kind: "ONE_TIME",
    slotUnit,
    dates: (event.schedule.dates ?? []).map(toCandidateDay),
    startDate: toCandidateDay(
      requireField(event.schedule.startDate, "startDate", event.schedule.kind),
    ),
    endDate: toCandidateDay(
      requireField(event.schedule.endDate, "endDate", event.schedule.kind),
    ),
    startMinuteOfDay: requireField(
      event.schedule.startMinuteOfDay,
      "startMinuteOfDay",
      event.schedule.kind,
    ),
    endMinuteOfDay: requireField(
      event.schedule.endMinuteOfDay,
      "endMinuteOfDay",
      event.schedule.kind,
    ),
    slotDurationMin: requireField(
      event.schedule.slotDurationMin,
      "slotDurationMin",
      event.schedule.kind,
    ),
  };
}

/**
 * The response shape the naive-time fields arrive in. `EventLike` does not
 * declare them — they ride through on the rest spread — so they are read back
 * through this rather than widening the constraint.
 */
type NaiveTimeCarrier = {
  votingDeadline?: string | null;
  confirmedSelections?: {
    startTime?: string;
    endTime?: string;
    startDate?: string;
    endDate?: string;
  }[];
};

/**
 * Validate the naive-time fields rather than asserting them.
 *
 * These are the only values in a response that become branded types, and a
 * bare assertion would let a malformed one through to be read as a
 * plausible-looking time — a calendar day sitting in `votingDeadline` reports
 * "00:00" rather than failing. Throwing here surfaces it as a query error at
 * the one place every read path passes through.
 */
function validateNaiveTimes(rest: object): Partial<NaiveTimeCarrier> {
  const carrier = rest as NaiveTimeCarrier;
  const validated: Partial<NaiveTimeCarrier> = {};

  if ("votingDeadline" in carrier) {
    validated.votingDeadline = carrier.votingDeadline
      ? wallClock(carrier.votingDeadline)
      : null;
  }

  if ("confirmedSelections" in carrier) {
    validated.confirmedSelections = carrier.confirmedSelections?.map(
      (selection) => ({
        ...selection,
        // Weekday selections carry startMinute/endMinute instead, so an absent
        // time stays absent rather than being rejected.
        ...(selection.startTime
          ? { startTime: wallClock(selection.startTime) }
          : {}),
        ...(selection.endTime ? { endTime: wallClock(selection.endTime) } : {}),
        ...(selection.startDate
          ? { startDate: toCandidateDay(selection.startDate) }
          : {}),
        ...(selection.endDate
          ? { endDate: toCandidateDay(selection.endDate) }
          : {}),
      }),
    );
  }

  return validated;
}

export function normalizeEventLike<T extends EventLike>(
  event: T,
): NormalizedEventLike<T> {
  const { type, schedule: _schedule, ...rest } = event;
  const normalized: Omit<T, "type" | "schedule"> & {
    type: EventType;
    schedule: EventSchedule;
  } = {
    ...rest,
    ...validateNaiveTimes(rest),
    type,
    schedule: buildSchedule(event),
  };

  // `WithNaiveTimes` cannot reduce while `T` is still generic, so the assertion
  // stands in for it. Every field it renames has been validated above.
  return normalized as NormalizedEventLike<T>;
}

export function normalizeMyEventsResponse(response: MyEventsResponse) {
  return response.map((event) => normalizeEventLike(event));
}

export function normalizeEventDetailResponse(response: EventDetailResponse) {
  return {
    ...response,
    event: normalizeEventLike(response.event),
  };
}

export function normalizeHostedEventDetailResponse(
  response: HostedEventDetailResponse,
) {
  return {
    ...response,
    event: normalizeEventLike(response.event),
  };
}

export function normalizeEventPublicInfoResponse(
  response: EventPublicInfoResponse,
) {
  return normalizeEventLike(response);
}
