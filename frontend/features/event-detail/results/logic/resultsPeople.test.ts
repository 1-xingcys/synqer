import { describe, expect, it } from "@jest/globals";
import {
  guestResultsParticipants,
  hostResultsParticipants,
  votesWithPictures,
} from "./resultsPeople";

describe("guestResultsParticipants", () => {
  const participant = {
    id: "p1",
    lineUserId: "line-1",
    userId: null,
    hasVoted: true,
    reminderSentAt: null,
    user: null,
  };

  it("reads the name and picture from the linked user", () => {
    expect(
      guestResultsParticipants([
        {
          ...participant,
          userId: "u1",
          user: { id: "u1", displayName: "Amy", avatarUrl: "amy.png" },
        },
      ]),
    ).toEqual([
      {
        userId: "u1",
        displayName: "Amy",
        pictureUrl: "amy.png",
        hasVoted: true,
      },
    ]);
  });

  it("falls back to the LINE id and the participant id", () => {
    expect(guestResultsParticipants([participant])).toEqual([
      {
        userId: "p1",
        displayName: "line-1",
        pictureUrl: undefined,
        hasVoted: true,
      },
    ]);
  });
});

describe("hostResultsParticipants", () => {
  it("falls back to the participant id and a placeholder name", () => {
    expect(hostResultsParticipants([{ id: "p1", hasVoted: false }])).toEqual([
      {
        userId: "p1",
        displayName: "Unknown",
        pictureUrl: undefined,
        hasVoted: false,
      },
    ]);
  });
});

describe("votesWithPictures", () => {
  it("adds the voter's picture when they are a participant", () => {
    const vote = { slotId: "a", userDisplayName: "Amy" };
    expect(
      votesWithPictures(
        [
          { ...vote, userId: "u1" },
          { ...vote, userId: "u2" },
        ],
        [
          {
            userId: "u1",
            displayName: "Amy",
            pictureUrl: "amy.png",
            hasVoted: true,
          },
        ],
      ),
    ).toEqual([
      { ...vote, userId: "u1", pictureUrl: "amy.png" },
      { ...vote, userId: "u2", pictureUrl: undefined },
    ]);
  });
});
