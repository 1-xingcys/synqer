import { describe, expect, it } from "@jest/globals";
import { isMissingRequired } from "./isMissingRequired";

const vote = (slotId: string, userId: string) => ({
  slotId,
  userId,
  userDisplayName: userId,
});
const votesBySlot = {
  a: [vote("a", "ann"), vote("a", "bob")],
  b: [vote("b", "ann"), vote("b", "cat")],
};
const check = (slotIds: string[], required: string[]) =>
  isMissingRequired(slotIds, votesBySlot, new Set(required));

describe("isMissingRequired", () => {
  it("needs every required person to make every slot", () => {
    expect(check(["a"], ["ann", "bob"])).toBe(false);
    expect(check(["b"], ["ann", "bob"])).toBe(true);
    expect(check(["a", "b"], ["ann"])).toBe(false);
    expect(check(["a", "b"], ["bob"])).toBe(true);
  });

  it("misses nobody when nobody is required", () => {
    expect(check(["a"], [])).toBe(false);
    expect(check(["without-votes"], [])).toBe(false);
  });

  it("does not mark places without a slot", () => {
    expect(check([], ["ann"])).toBe(false);
  });
});
