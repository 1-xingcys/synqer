import { describe, expect, it } from "@jest/globals";
import { confirmationState } from "./confirmationState";

const set = (...ids: string[]) => new Set(ids);

describe("confirmationState", () => {
  it("shows only committed slots while there is no draft", () => {
    expect(confirmationState(["a", "b"], { committed: set("b") })).toBe(
      "committed",
    );
    expect(confirmationState(["a"], { committed: set("b") })).toBe("none");
    expect(confirmationState(["a"], {})).toBe("none");
  });

  it("compares a draft with what it started from", () => {
    const draft = {
      committed: set("kept", "removed"),
      baseline: set("kept", "removed"),
      staged: set("kept", "added"),
    };
    expect(confirmationState(["kept"], draft)).toBe("committed");
    expect(confirmationState(["added"], draft)).toBe("staged-add");
    expect(confirmationState(["removed"], draft)).toBe("staged-remove");
    expect(confirmationState(["other"], draft)).toBe("none");
  });

  it("marks a merged cell as removed when any of it is removed", () => {
    expect(
      confirmationState(["kept", "removed"], {
        committed: set("kept", "removed"),
        baseline: set("kept", "removed"),
        staged: set("kept"),
      }),
    ).toBe("staged-remove");
  });
});
