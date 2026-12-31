import { describe, expect, it } from "@jest/globals";
import { votesCoveringAll } from "./votesCoveringAll";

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
const names = (slotIds: string[], selected = everyone) =>
  votesCoveringAll(slotIds, votesBySlot, selected).map((v) => v.userId);

describe("votesCoveringAll", () => {
  it("keeps people who can make every slot", () => {
    expect(names(["a"])).toEqual(["ann", "bob"]);
    expect(names(["a", "b"])).toEqual(["ann"]);
    expect(names(["a", "without-votes"])).toEqual([]);
  });

  it("ignores people who are filtered out", () => {
    expect(names(["a", "b"], new Set(["bob"]))).toEqual([]);
  });

  it("returns nobody for no slots", () => {
    expect(names([])).toEqual([]);
  });
});
