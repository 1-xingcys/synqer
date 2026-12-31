import { describe, expect, it } from "@jest/globals";
import { updateSlotDraft } from "./slotDraft";

const allSlotIds = ["a", "b", "c", "d"];
const draftOf = (slotIds: string[], baselineSlotIds: string[]) => ({
  slotIds,
  baselineSlotIds,
  updatedAt: "2027-01-01T00:00:00.000Z",
});

describe("updateSlotDraft", () => {
  it("starts a draft from the saved slots", () => {
    expect(
      updateSlotDraft({
        draft: null,
        savedSlotIds: ["b"],
        addSlotIds: ["a"],
        removeSlotIds: [],
        allSlotIds,
      }),
    ).toMatchObject({ slotIds: ["a", "b"], baselineSlotIds: ["b"] });
  });

  it("continues an existing draft and keeps its baseline", () => {
    expect(
      updateSlotDraft({
        draft: draftOf(["a", "b"], ["b"]),
        savedSlotIds: ["d"],
        addSlotIds: ["c"],
        removeSlotIds: ["b"],
        allSlotIds,
      }),
    ).toMatchObject({ slotIds: ["a", "c"], baselineSlotIds: ["b"] });
  });

  it("drops the draft once it matches the baseline again", () => {
    expect(
      updateSlotDraft({
        draft: draftOf(["a", "b"], ["b"]),
        savedSlotIds: ["b"],
        addSlotIds: [],
        removeSlotIds: ["a"],
        allSlotIds,
      }),
    ).toBeNull();
  });

  it("keeps a draft that clears every saved slot", () => {
    expect(
      updateSlotDraft({
        draft: null,
        savedSlotIds: ["b"],
        addSlotIds: [],
        removeSlotIds: ["b"],
        allSlotIds,
      }),
    ).toMatchObject({ slotIds: [], baselineSlotIds: ["b"] });
  });

  it("ignores slots the event does not have", () => {
    expect(
      updateSlotDraft({
        draft: null,
        savedSlotIds: [],
        addSlotIds: ["gone"],
        removeSlotIds: [],
        allSlotIds,
      }),
    ).toBeNull();
  });
});
