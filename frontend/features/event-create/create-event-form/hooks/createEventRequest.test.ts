import { describe, expect, it } from "@jest/globals";
import { calendarDay } from "@/lib/time";
import { VoteMode } from "@/types/event";
import type { CreateEventFormData } from "../types";
import { toCreateEventRequest } from "./createEventRequest";

const formData: CreateEventFormData = {
  eventType: "ONE_TIME",
  title: "Trip",
  description: "",
  dates: [calendarDay("2027-08-07"), calendarDay("2027-08-14")],
  weekdays: ["MONDAY"],
  slotUnit: "TIME",
  startTime: "09:00",
  endTime: "17:00",
  timeZone: "Asia/Taipei",
  defaultGranularityMin: 30,
  defaultVoteMode: VoteMode.AVAILABLE,
  shareVoteToChat: true,
  votingDeadlineEnabled: true,
  votingDeadline: calendarDay("2027-08-06"),
  votingDeadlineTime: "23:45",
  votingDeadlineTouched: false,
  lineGroupId: null,
  selectedLineUserIds: [],
};

describe("toCreateEventRequest", () => {
  it("sends the chosen dates and no range for a one-time event", () => {
    const request = toCreateEventRequest(formData);

    expect(request).toMatchObject({
      type: "ONE_TIME",
      dates: ["2027-08-07", "2027-08-14"],
      votingDeadline: "2027-08-06T23:45:00.000Z",
    });
    expect(request).not.toHaveProperty("startDate");
    expect(request).not.toHaveProperty("endDate");
    expect(request.weekdays).toBeUndefined();
  });

  it("sends weekdays and no dates for a recurring event", () => {
    const request = toCreateEventRequest({
      ...formData,
      eventType: "RECURRING",
    });

    expect(request.weekdays).toEqual(["MONDAY"]);
    expect(request.dates).toBeUndefined();
  });

  it("sends an all-day event without times", () => {
    const request = toCreateEventRequest({ ...formData, slotUnit: "DAY" });

    expect(request.slotUnit).toBe("DAY");
    expect(request).not.toHaveProperty("startTime");
    expect(request).not.toHaveProperty("endTime");
    expect(request).not.toHaveProperty("slotDurationMin");
  });

  it("keeps a recurring event timed even if all-day was left on", () => {
    expect(
      toCreateEventRequest({
        ...formData,
        eventType: "RECURRING",
        slotUnit: "DAY",
      }),
    ).toMatchObject({ slotUnit: "TIME", startTime: "09:00", endTime: "17:00" });
  });

  it("omits a deadline that is switched off", () => {
    expect(
      toCreateEventRequest({ ...formData, votingDeadlineEnabled: false })
        .votingDeadline,
    ).toBeUndefined();
  });
});
