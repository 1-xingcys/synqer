import { describe, expect, it } from "@jest/globals";
import {
  getDefaultVotingDeadline,
  withSyncedVotingDeadline,
} from "./proposedDeadline";
import { CreateEventFormData, DEFAULT_WEEKDAYS } from "../types";
import {
  DEFAULT_GRANULARITY,
  DEFAULT_SHARE_VOTE_TO_CHAT,
  DEFAULT_VOTE_MODE,
} from "@/lib/event/eventPreference";
import { calendarDay } from "@/lib/time";

function buildFormData(
  overrides: Partial<CreateEventFormData> = {},
): CreateEventFormData {
  return {
    eventType: "ONE_TIME",
    title: "Team sync",
    description: "",
    dates: [calendarDay("2026-07-20"), calendarDay("2026-07-22")],
    weekdays: DEFAULT_WEEKDAYS,
    slotUnit: "TIME",
    startTime: "09:00",
    endTime: "17:00",
    timeZone: "America/New_York",
    defaultGranularityMin: DEFAULT_GRANULARITY,
    defaultVoteMode: DEFAULT_VOTE_MODE,
    shareVoteToChat: DEFAULT_SHARE_VOTE_TO_CHAT,
    votingDeadlineEnabled: false,
    votingDeadline: null,
    votingDeadlineTime: null,
    votingDeadlineTouched: false,
    lineGroupId: null,
    selectedLineUserIds: [],
    ...overrides,
  };
}

describe("getDefaultVotingDeadline - one-time events", () => {
  it("proposes the event start when it is still ahead", () => {
    const now = new Date("2026-07-13T12:00:00.000Z");

    const result = getDefaultVotingDeadline(buildFormData(), now);

    expect(result!.date).toBe("2026-07-20");
    expect(result!.time).toBe("09:00");
  });

  it("falls back to the end of the window when the start has already passed", () => {
    // 2026-07-20T16:00Z = 12:00 in America/New_York, past the 09:00 start.
    // Proposing 09:00 would close voting the moment the event is created.
    const now = new Date("2026-07-20T16:00:00.000Z");

    const result = getDefaultVotingDeadline(buildFormData(), now);

    expect(result!.date).toBe("2026-07-20");
    expect(result!.time).toBe("17:00");
  });

  it("folds a 24:00 end time onto the last selectable deadline slot", () => {
    // The deadline TimePicker runs in "start" mode and cannot represent 24:00.
    const now = new Date("2026-07-20T16:00:00.000Z");

    const result = getDefaultVotingDeadline(
      buildFormData({ endTime: "24:00" }),
      now,
    );

    expect(result!.time).toBe("23:45");
  });

  it("returns null when no start date is picked", () => {
    const now = new Date("2026-07-13T12:00:00.000Z");

    expect(
      getDefaultVotingDeadline(buildFormData({ dates: [] }), now),
    ).toBeNull();
  });
});

describe("getDefaultVotingDeadline - all-day events", () => {
  const propose = (now: string) =>
    getDefaultVotingDeadline(buildFormData({ slotUnit: "DAY" }), new Date(now));

  it("proposes the night before the first day", () => {
    expect(propose("2026-07-13T12:00:00.000Z")).toEqual({
      date: "2026-07-19",
      time: "23:45",
    });
  });

  it("keeps the night before until it has passed in the event's zone", () => {
    // 23:44 on 2026-07-19 in New York, then 23:45.
    expect(propose("2026-07-20T03:44:00.000Z")!.date).toBe("2026-07-19");
    expect(propose("2026-07-20T03:45:00.000Z")).toEqual({
      date: "2026-07-20",
      time: "23:45",
    });
  });
});

describe("getDefaultVotingDeadline - recurring events", () => {
  it("proposes one week out at the end of the daily window", () => {
    // Recurring events have no event start to track, so they get a fixed
    // week-long window to collect availability.
    const now = new Date("2026-07-13T12:00:00.000Z");

    const result = getDefaultVotingDeadline(
      buildFormData({ eventType: "RECURRING" }),
      now,
    );

    expect(result!.date).toBe("2026-07-20");
    expect(result!.time).toBe("17:00");
  });

  it("rolls over month boundaries", () => {
    const now = new Date("2026-07-28T12:00:00.000Z");

    const result = getDefaultVotingDeadline(
      buildFormData({ eventType: "RECURRING" }),
      now,
    );

    expect(result!.date).toBe("2026-08-04");
  });

  it("counts the week from today in the event's time zone", () => {
    // Still 2026-07-15 in America/New_York, so one week out is 07-22.
    const now = new Date("2026-07-16T02:00:00.000Z");

    const result = getDefaultVotingDeadline(
      buildFormData({ eventType: "RECURRING" }),
      now,
    );

    expect(result!.date).toBe("2026-07-22");
  });

  it("ignores the start date entirely", () => {
    const now = new Date("2026-07-13T12:00:00.000Z");

    const result = getDefaultVotingDeadline(
      buildFormData({ eventType: "RECURRING", dates: [] }),
      now,
    );

    expect(result!.date).toBe("2026-07-20");
  });
});

describe("withSyncedVotingDeadline", () => {
  const now = new Date("2026-07-13T12:00:00.000Z");

  it("fills the deadline fields while untouched", () => {
    const result = withSyncedVotingDeadline(buildFormData(), now);

    expect(result.votingDeadline!).toBe("2026-07-20");
    expect(result.votingDeadlineTime).toBe("09:00");
  });

  it("keeps tracking the schedule as the start date moves", () => {
    const moved = withSyncedVotingDeadline(
      buildFormData({ dates: [calendarDay("2026-08-03")] }),
      now,
    );

    expect(moved.votingDeadline!).toBe("2026-08-03");
  });

  it("recomputes when all-day is switched on", () => {
    const timed = withSyncedVotingDeadline(buildFormData(), now);
    const allDay = withSyncedVotingDeadline({ ...timed, slotUnit: "DAY" }, now);

    expect(allDay.votingDeadline).toBe("2026-07-19");
    expect(allDay.votingDeadlineTime).toBe("23:45");
  });

  it("leaves a host-edited deadline alone", () => {
    const edited = buildFormData({
      votingDeadline: calendarDay("2026-07-05"),
      votingDeadlineTime: "12:30",
      votingDeadlineTouched: true,
    });

    const result = withSyncedVotingDeadline(edited, now);

    expect(result.votingDeadline!).toBe("2026-07-05");
    expect(result.votingDeadlineTime).toBe("12:30");
  });

  it("clears the proposal when there is nothing to propose", () => {
    const result = withSyncedVotingDeadline(buildFormData({ dates: [] }), now);

    expect(result.votingDeadline).toBeNull();
    expect(result.votingDeadlineTime).toBeNull();
  });
});
