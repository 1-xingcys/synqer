import { describe, expect, it } from "@jest/globals";
import { cellSelectionState } from "./cellSelectionState";

const set = (...ids: string[]) => new Set(ids);

describe("cellSelectionState", () => {
  it("shows only committed slots while there is no draft", () => {
    expect(cellSelectionState(["a", "b"], { committed: set("b") })).toBe(
      "committed",
    );
    expect(cellSelectionState(["a"], { committed: set("b") })).toBe("none");
    expect(cellSelectionState(["a"], {})).toBe("none");
  });

  it("compares a draft with what it started from", () => {
    const draft = {
      committed: set("kept", "removed"),
      baseline: set("kept", "removed"),
      staged: set("kept", "added"),
    };
    expect(cellSelectionState(["kept"], draft)).toBe("committed");
    expect(cellSelectionState(["added"], draft)).toBe("staged-add");
    expect(cellSelectionState(["removed"], draft)).toBe("staged-remove");
    expect(cellSelectionState(["other"], draft)).toBe("none");
  });

  it("marks a merged cell as removed when any of it is removed", () => {
    expect(
      cellSelectionState(["kept", "removed"], {
        committed: set("kept", "removed"),
        baseline: set("kept", "removed"),
        staged: set("kept"),
      }),
    ).toBe("staged-remove");
  });
});
