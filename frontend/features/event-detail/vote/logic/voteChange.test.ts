import { describe, expect, it } from "@jest/globals";
import { getVoteCellState, getVoteChange } from "./voteChange";

describe("getVoteChange", () => {
  const change = (selected: string[], committed: string[]) =>
    getVoteChange(["a", "b"], new Set(selected), new Set(committed));

  it("reports nothing when the cell matches the submitted vote", () => {
    expect(change([], [])).toBe("none");
    expect(change(["a"], ["a"])).toBe("none");
  });

  it("tells additions, removals and a mix of both apart", () => {
    expect(change(["a", "b"], ["a"])).toBe("added");
    expect(change([], ["a", "b"])).toBe("removed");
    expect(change(["a"], ["b"])).toBe("mixed");
  });

  it("ignores changes in other cells", () => {
    expect(change(["z"], ["y"])).toBe("none");
  });
});

describe("getVoteCellState", () => {
  it("shows a deselected cell as removed only if it was submitted", () => {
    expect(getVoteCellState({ isSelected: false, change: "removed" })).toBe(
      "removed",
    );
    expect(getVoteCellState({ isSelected: false, change: "none" })).toBe(
      "none",
    );
  });

  it("shows a selected cell as staged until it is submitted", () => {
    expect(getVoteCellState({ isSelected: true, change: "added" })).toBe(
      "staged",
    );
    expect(getVoteCellState({ isSelected: true, change: "none" })).toBe(
      "committed",
    );
  });

  it("keeps a partly selected cell partial whatever changed in it", () => {
    expect(
      getVoteCellState({
        isSelected: false,
        isPartiallySelected: true,
        change: "removed",
      }),
    ).toBe("partial");
  });
});
