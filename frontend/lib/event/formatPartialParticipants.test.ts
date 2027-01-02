import { describe, expect, it } from "@jest/globals";
import { calendarDay } from "@/lib/time";
import { formatPartialParticipants } from "./formatPartialParticipants";

const days = (startDay: string, endDay = startDay) => ({
  axisType: "DATE" as const,
  startDay: calendarDay(startDay),
  endDay: calendarDay(endDay),
});
const time = (startMinute: number, endMinute: number) => ({
  axis: days("2027-01-09"),
  startMinute,
  endMinute,
});
const wholeDays = (startDay: string, endDay?: string) => ({
  axis: days(startDay, endDay),
  startMinute: 0,
  endMinute: 1440,
});

describe("formatPartialParticipants", () => {
  it("adds the times each person can make", () => {
    const people = [
      { name: "小安", availableRanges: [time(1140, 1200)] },
      {
        name: "阿傑",
        availableRanges: [time(1140, 1170), time(1230, 1260)],
      },
    ];

    expect(formatPartialParticipants(people, "TIME", "zh-TW")).toBe(
      "小安（可以 19:00–20:00）、阿傑（可以 19:00–19:30、20:30–21:00）",
    );
    expect(formatPartialParticipants(people.slice(1), "TIME", "en")).toBe(
      "阿傑 (available 19:00–19:30, 20:30–21:00)",
    );
  });

  it("adds days for an all-day event", () => {
    expect(
      formatPartialParticipants(
        [
          {
            name: "小安",
            availableRanges: [
              wholeDays("2027-08-01", "2027-08-02"),
              wholeDays("2027-08-05"),
            ],
          },
        ],
        "DAY",
        "zh-TW",
      ),
    ).toBe("小安（可以 8/1–8/2、8/5）");
  });
});
