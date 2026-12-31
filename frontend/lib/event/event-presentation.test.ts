import { describe, expect, it } from "@jest/globals";
import { EventWithCapabilities, EventSchedule } from "@/types/event";
import {
  formatAxisKeyLabel,
  formatAxisSpansLabel,
  formatEventCandidateDayDetail,
  formatEventCandidateDaySummary,
  formatEventDateRangeLabel,
} from "@/lib/event/event-presentation";
import { mergeAxisSpans } from "@/lib/event/axisSpan";
import { calendarDay } from "@/lib/time";

type EventFixture = EventWithCapabilities & {
  schedule?: EventSchedule;
  type?: import("@/types/event").EventType;
};

const recurringEvent: EventFixture = {
  type: "RECURRING",
  capabilities: {
    supportsCompletion: false,
    supportsCalendarConflict: false,
    supportsAddToCalendar: false,
  },
  schedule: {
    kind: "RECURRING",
    weekdays: ["MONDAY", "WEDNESDAY", "FRIDAY"],
    startMinuteOfDay: 540,
    endMinuteOfDay: 660,
    slotDurationMin: 30,
    slotUnit: "TIME",
  },
};

const oneTimeEvent: EventFixture = {
  type: "ONE_TIME",
  capabilities: {
    supportsCompletion: false,
    supportsCalendarConflict: false,
    supportsAddToCalendar: false,
  },
  schedule: {
    kind: "ONE_TIME",
    // Post-normalizer shape: the boundary has already turned the wire's naive
    // UTC-midnight timestamps into calendar days.
    dates: ["2026-07-30", "2026-07-31", "2026-08-01", "2026-08-02"].map((day) =>
      calendarDay(day),
    ),
    startDate: calendarDay("2026-07-30"),
    endDate: calendarDay("2026-08-02"),
    startMinuteOfDay: 540,
    endMinuteOfDay: 660,
    slotDurationMin: 30,
    slotUnit: "TIME",
  },
};

describe("event-presentation", () => {
  it("formats recurring candidate day summary without time range", () => {
    expect(formatEventCandidateDaySummary(recurringEvent, "en-US")).toBe(
      "Mon, Wed, Fri",
    );
  });

  it("uses short weekday labels in zh-TW rather than narrow ones", () => {
    expect(formatEventCandidateDaySummary(recurringEvent, "zh-TW")).toBe(
      "週一, 週三, 週五",
    );
  });

  it("keeps one-time candidate dates on the stored calendar day", () => {
    expect(formatEventCandidateDaySummary(oneTimeEvent, "en-US")).toBe(
      "2026/07/30 ~ 2026/08/02",
    );
  });

  describe("formatAxisKeyLabel", () => {
    // Date spans are date-only calendar days, which parse as UTC midnight;
    // reading them with local getters shifts them to the previous day for
    // viewers west of UTC. Run under `TZ=America/New_York` to exercise that
    // path — the label has to match the column header the user clicked in
    // every zone.
    it("labels a date span with its month and day", () => {
      expect(
        formatAxisKeyLabel(
          {
            axisType: "DATE",
            startDay: calendarDay("2026-07-30"),
            endDay: calendarDay("2026-07-30"),
          },
          "en-US",
        ),
      ).toBe("7/30");
      expect(
        formatAxisKeyLabel(
          {
            axisType: "DATE",
            startDay: calendarDay("2026-01-01"),
            endDay: calendarDay("2026-01-01"),
          },
          "en-US",
        ),
      ).toBe("1/1");
    });

    it("labels a weekday span with its weekday name", () => {
      expect(
        formatAxisKeyLabel({ axisType: "WEEKDAY", weekday: "MONDAY" }, "en-US"),
      ).toBe("Mon");
    });
  });

  describe("formatEventDateRangeLabel", () => {
    // Calendar days must render identically in every runner zone.
    it("keeps a one-time range on the stored calendar days", () => {
      expect(formatEventDateRangeLabel(oneTimeEvent.schedule, "en-US")).toBe(
        "Jul 30 - Aug 2, 2026",
      );
    });

    it("spells out both years when the range crosses a year boundary", () => {
      expect(
        formatEventDateRangeLabel(
          {
            kind: "ONE_TIME",
            dates: ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"].map(
              (day) => calendarDay(day),
            ),
            startDate: calendarDay("2026-12-30"),
            endDate: calendarDay("2027-01-02"),
            startMinuteOfDay: 540,
            endMinuteOfDay: 660,
            slotDurationMin: 30,
            slotUnit: "TIME",
          },
          "en-US",
        ),
      ).toBe("Dec 30, 2026 - Jan 2, 2027");
    });

    it("lists weekdays for recurring events", () => {
      expect(formatEventDateRangeLabel(recurringEvent.schedule, "en-US")).toBe(
        "Mon, Wed, Fri",
      );
    });

    it("returns an empty label when there is no schedule", () => {
      expect(formatEventDateRangeLabel(undefined, "en-US")).toBe("");
    });
  });
});

const scheduleOf = (...days: string[]): EventSchedule => {
  const dates = days.map((day) => calendarDay(day));
  return {
    kind: "ONE_TIME",
    dates,
    startDate: dates[0],
    endDate: dates[dates.length - 1],
    startMinuteOfDay: 540,
    endMinuteOfDay: 660,
    slotDurationMin: 15,
    slotUnit: "TIME",
  };
};

describe("sparse candidate dates", () => {
  const type = "ONE_TIME" as const;
  const sparse = scheduleOf("2027-08-01", "2027-08-02", "2027-08-07");

  it("shows a single day once", () => {
    const schedule = scheduleOf("2027-08-01");
    expect(formatEventCandidateDaySummary({ type, schedule }, "en")).toBe(
      "2027/08/01",
    );
    expect(formatEventDateRangeLabel(schedule, "en-US")).toBe("Aug 1, 2027");
  });

  it("adds the day count to compact labels", () => {
    expect(
      formatEventCandidateDaySummary({ type, schedule: sparse }, "zh-TW"),
    ).toBe("2027/08/01 ~ 2027/08/07（共 3 天）");
    expect(
      formatEventCandidateDaySummary({ type, schedule: sparse }, "en"),
    ).toBe("2027/08/01 ~ 2027/08/07 (3 days)");
    expect(formatEventDateRangeLabel(sparse, "en-US")).toBe(
      "Aug 1 - Aug 7, 2027 (3 days)",
    );
  });

  it("lists every run in the detailed label", () => {
    expect(
      formatEventCandidateDayDetail({ type, schedule: sparse }, "zh-TW"),
    ).toBe("2027/08/01 ~ 2027/08/02、2027/08/07");
    expect(
      formatEventCandidateDayDetail({ type, schedule: sparse }, "en"),
    ).toBe("2027/08/01 ~ 2027/08/02, 2027/08/07");
  });

  it("falls back to the range ends when a row has no dates", () => {
    const schedule: EventSchedule = {
      ...sparse,
      kind: "ONE_TIME",
      dates: [],
      startDate: calendarDay("2025-12-13"),
      endDate: calendarDay("2025-12-11"),
    };
    expect(formatEventCandidateDaySummary({ type, schedule }, "en")).toBe(
      "2025/12/13 ~ 2025/12/11",
    );
    expect(formatEventCandidateDayDetail({ type, schedule }, "en")).toBe(
      "2025/12/13 ~ 2025/12/11",
    );
  });

  it("labels the runs of a grid selection", () => {
    const spans = mergeAxisSpans(
      ["2027-08-01", "2027-08-02", "2027-08-07"].map((value) => {
        const day = calendarDay(value);
        return { axisType: "DATE" as const, startDay: day, endDay: day };
      }),
    );
    expect(formatAxisSpansLabel(spans, "zh-TW")).toBe("8/1 ~ 8/2、8/7");
  });
});
