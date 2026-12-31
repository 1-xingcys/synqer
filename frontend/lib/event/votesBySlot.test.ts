import { describe, expect, it } from "@jest/globals";
import { groupVotesBySlot } from "./votesBySlot";

describe("groupVotesBySlot", () => {
  it("groups votes and leaves out slots without any", () => {
    const votes = [
      { slotId: "a", userId: "1" },
      { slotId: "b", userId: "1" },
      { slotId: "a", userId: "2" },
    ];
    expect(groupVotesBySlot(votes)).toEqual({
      a: [votes[0], votes[2]],
      b: [votes[1]],
    });
  });
});
