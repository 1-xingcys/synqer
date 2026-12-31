import { describe, expect, it } from "@jest/globals";
import { hasUserVoted } from "./votes";

describe("hasUserVoted", () => {
  it("matches the participant by user id or by the linked user", () => {
    expect(hasUserVoted([{ userId: "a", hasVoted: true }], "a")).toBe(true);
    expect(hasUserVoted([{ user: { id: "a" }, hasVoted: true }], "a")).toBe(
      true,
    );
  });

  it("ignores participants who have not voted and other people", () => {
    const participants = [
      { userId: "a", hasVoted: false },
      { userId: "b", hasVoted: true },
    ];
    expect(hasUserVoted(participants, "a")).toBe(false);
  });

  it("is false while the visitor is unknown", () => {
    expect(hasUserVoted([{ hasVoted: true }], undefined)).toBe(false);
  });
});
