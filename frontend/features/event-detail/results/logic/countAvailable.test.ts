import { describe, expect, it } from "@jest/globals";
import { countAvailable } from "./countAvailable";

const vote = (slotId: string, userId: string) => ({
  slotId,
  userId,
  userDisplayName: userId,
});
const votesBySlot = {
  a: [vote("a", "ann"), vote("a", "bob"), vote("a", "bob")],
  b: [vote("b", "ann"), vote("b", "cat")],
};
const everyone = new Set(["ann", "bob", "cat"]);
const count = (slotIds: string[], selected = everyone) =>
  countAvailable(slotIds, votesBySlot, selected);

describe("countAvailable", () => {
  it("counts people who can make every slot, once each", () => {
    expect(count(["a"])).toBe(2);
    expect(count(["a", "b"])).toBe(1);
    expect(count(["a", "without-votes"])).toBe(0);
  });

  it("ignores people who are filtered out", () => {
    expect(count(["a", "b"], new Set(["bob"]))).toBe(0);
  });

  it("counts nobody for no slots", () => {
    expect(count([])).toBe(0);
  });
});
