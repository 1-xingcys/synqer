import { describe, expect, it } from "@jest/globals";
import { VoteMode } from "@/types/event";
import { getVoteStatus } from "./voteStatus";

const status = (input: Partial<Parameters<typeof getVoteStatus>[0]> = {}) =>
  getVoteStatus({
    commitFeedback: "idle",
    isCommitting: false,
    hasStagedVoteDraft: false,
    hasCommittedVote: false,
    voteMode: VoteMode.AVAILABLE,
    isMarkingAllAvailable: false,
    hasSaveFailed: false,
    ...input,
  });

describe("getVoteStatus", () => {
  it("offers all available only to a first vote in unavailable mode", () => {
    const voteMode = VoteMode.UNAVAILABLE;
    expect(status({ voteMode })).toBe("allAvailablePrompt");
    expect(status()).toBe("none");
    expect(status({ voteMode, hasCommittedVote: true })).toBe("none");
    expect(status({ voteMode, hasStagedVoteDraft: true })).toBe("staged");
  });

  it("holds the prompt until the draft of all available arrives", () => {
    const isMarkingAllAvailable = true;
    expect(status({ isMarkingAllAvailable })).toBe("allAvailablePrompt");
    expect(status({ isMarkingAllAvailable, hasStagedVoteDraft: true })).toBe(
      "staged",
    );
  });

  it("reports an unsaved change beside whatever can still be done", () => {
    const hasSaveFailed = true;
    expect(status({ hasSaveFailed })).toBe("saveFailed");
    expect(status({ hasSaveFailed, hasCommittedVote: true })).toBe(
      "saveFailed",
    );
    expect(status({ hasSaveFailed, hasStagedVoteDraft: true })).toBe("staged");
    expect(status({ hasSaveFailed, voteMode: VoteMode.UNAVAILABLE })).toBe(
      "allAvailablePrompt",
    );
  });

  it("puts the result of a commit first", () => {
    const hasStagedVoteDraft = true;
    expect(status({ hasStagedVoteDraft, commitFeedback: "success" })).toBe(
      "committed",
    );
    expect(status({ commitFeedback: "error" })).toBe("staged");
    expect(status({ isCommitting: true })).toBe("staged");
  });
});
