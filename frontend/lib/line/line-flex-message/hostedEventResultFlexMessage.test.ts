import { describe, expect, it } from "@jest/globals";
import { buildHostedEventResultFlexMessageFromSummary } from "@/lib/line/line-flex-message/hostedEventResultFlexMessage";

type FlexTextNode = {
  text?: string;
};

type FlexBoxNode = {
  contents?: Array<FlexBoxNode | FlexTextNode>;
};

describe("hostedEventResultFlexMessage", () => {
  it("formats recurring confirmed ranges with the shared confirmed format", () => {
    const message = buildHostedEventResultFlexMessageFromSummary({
      eventId: "event-1",
      eventTitle: "Team Sync",
      locale: "en-US",
      summary: {
        totalExpected: 3,
        ranges: [
          {
            axis: { axisType: "WEEKDAY", weekday: "MONDAY" },
            startMinute: 600,
            endMinute: 720,
            slotUnit: "TIME",
            availableCount: 2,
            partialParticipants: [],
            unavailableParticipants: [{ name: "Alex" }],
          },
        ],
        notVotedParticipants: [],
      },
    });

    const bodyContents = (
      message.contents as {
        body: { contents: FlexBoxNode[] };
      }
    ).body.contents;
    const rangeSection = bodyContents[2];
    const slotLabel = (rangeSection.contents?.[0] as FlexBoxNode | undefined)
      ?.contents?.[0] as FlexTextNode | undefined;

    expect(slotLabel?.text).toBe("(Mon) 10:00 - 12:00");
  });

  it("puts one not-voted row after every range", () => {
    const range = {
      axis: { axisType: "WEEKDAY", weekday: "MONDAY" },
      startMinute: 600,
      endMinute: 720,
      slotUnit: "TIME",
      availableCount: 1,
      unavailableParticipants: [{ name: "Ben" }],
    } as const;
    const message = buildHostedEventResultFlexMessageFromSummary({
      eventId: "event-1",
      eventTitle: "Team Sync",
      locale: "en-US",
      summary: {
        totalExpected: 3,
        ranges: [
          {
            ...range,
            partialParticipants: [],
            unavailableParticipants: [{ name: "Ben" }],
          },
          {
            ...range,
            partialParticipants: [],
            unavailableParticipants: [{ name: "Ben" }],
          },
        ],
        notVotedParticipants: [{ name: "Cat" }],
      },
    });

    const bodyContents = (
      message.contents as {
        body: { contents: FlexBoxNode[] };
      }
    ).body.contents;
    const lastRow = bodyContents[bodyContents.length - 1];

    expect(bodyContents).toHaveLength(5);
    expect((lastRow.contents?.[1] as FlexTextNode).text).toBe("Cat");
    expect(JSON.stringify(bodyContents).match(/Not voted/g)).toHaveLength(1);
  });

  it("truncates a long not-voted row to stay within the size cap", () => {
    const message = buildHostedEventResultFlexMessageFromSummary({
      eventId: "event-1",
      eventTitle: "Team Sync",
      locale: "en-US",
      summary: {
        totalExpected: 2000,
        ranges: [
          {
            axis: { axisType: "WEEKDAY", weekday: "MONDAY" },
            startMinute: 600,
            endMinute: 720,
            slotUnit: "TIME",
            availableCount: 0,
            partialParticipants: [],
            unavailableParticipants: [],
          },
        ],
        notVotedParticipants: Array.from({ length: 2000 }, (_, index) => ({
          name: `Participant with a long display name ${index}`,
        })),
      },
    });

    const bodyContents = (
      message.contents as {
        body: { contents: FlexBoxNode[] };
      }
    ).body.contents;
    const names = (
      bodyContents[bodyContents.length - 1].contents?.[1] as FlexTextNode
    ).text;

    expect(names?.endsWith("…")).toBe(true);
    expect(bodyContents).toHaveLength(4);
    expect(
      new TextEncoder().encode(JSON.stringify(message)).length,
    ).toBeLessThanOrEqual(28 * 1024);
  });

  it("puts people who can make part of a range above those who cannot", () => {
    const message = buildHostedEventResultFlexMessageFromSummary({
      eventId: "event-1",
      eventTitle: "聚餐",
      locale: "zh-TW",
      summary: {
        totalExpected: 3,
        ranges: [
          {
            axis: { axisType: "WEEKDAY", weekday: "MONDAY" },
            startMinute: 1140,
            endMinute: 1260,
            slotUnit: "TIME",
            availableCount: 1,
            partialParticipants: [
              {
                name: "小安",
                availableRanges: [
                  {
                    axis: { axisType: "WEEKDAY", weekday: "MONDAY" },
                    startMinute: 1140,
                    endMinute: 1200,
                  },
                ],
              },
            ],
            unavailableParticipants: [{ name: "阿傑" }],
          },
        ],
        notVotedParticipants: [],
      },
    });

    const { contents } = (
      message.contents as { body: { contents: FlexBoxNode[] } }
    ).body;
    const rows = (contents[2].contents as FlexBoxNode[])
      .slice(2)
      .map((row) => row.contents?.map((node) => (node as FlexTextNode).text));
    expect(rows).toEqual([
      ["部分不行", "小安（可以 19:00–20:00）"],
      ["不能出席", "阿傑"],
    ]);
  });
});
