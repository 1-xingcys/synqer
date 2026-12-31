import { buildHostedEventResultSummary } from "./hostedEventResultSummary";

describe("buildHostedEventResultSummary", () => {
  it("separates not-voted participants from unavailable ones", () => {
    const summary = buildHostedEventResultSummary({
      slotUnit: "TIME",
      confirmedSlots: [
        {
          id: "s1",
          axisType: "DATE",
          axisDate: "2026-11-10",
          startMinute: 540,
          endMinute: 600,
        },
      ],
      votes: [{ slotId: "s1", userId: "a" }],
      expectedParticipants: [
        { id: "1", userId: "a", displayName: "Amy", hasVoted: true },
        { id: "2", userId: "b", displayName: "Ben", hasVoted: true },
        { id: "3", userId: "c", displayName: "Cat", hasVoted: false },
      ],
    });

    expect(summary.totalExpected).toBe(3);
    expect(summary.ranges[0].availableCount).toBe(1);
    expect(summary.ranges[0].unavailableParticipants).toEqual([
      { name: "Ben" },
    ]);
    expect(summary.notVotedParticipants).toEqual([{ name: "Cat" }]);
  });

  it("counts only people free on every day of a merged range", () => {
    const daySlot = (id: string, axisDate: string) => ({
      id,
      axisType: "DATE" as const,
      axisDate,
      startMinute: 0,
      endMinute: 1440,
    });
    const summary = buildHostedEventResultSummary({
      slotUnit: "DAY",
      confirmedSlots: [
        daySlot("s1", "2027-08-01"),
        daySlot("s2", "2027-08-02"),
      ],
      votes: [
        { slotId: "s1", userId: "a" },
        { slotId: "s2", userId: "a" },
        { slotId: "s1", userId: "b" },
      ],
      expectedParticipants: [
        { id: "1", userId: "a", displayName: "Amy", hasVoted: true },
        { id: "2", userId: "b", displayName: "Ben", hasVoted: true },
      ],
    });

    expect(summary.ranges).toHaveLength(1);
    expect(summary.ranges[0]).toMatchObject({
      slotUnit: "DAY",
      availableCount: 1,
      unavailableParticipants: [{ name: "Ben" }],
    });
  });
});
