import { describe, expect, it } from "@jest/globals";
import { hasUnseenPagesAhead } from "./unseenPages";

const isAhead = (currentPage: number, seen: string, selected = "") =>
  hasUnseenPagesAhead({
    dates: ["a", "b", "c", "d", "e"],
    datesPerPage: 2,
    currentPage,
    seenDates: new Set(seen),
    hasSelection: (date) => selected.includes(date),
  });

describe("hasUnseenPagesAhead", () => {
  it("is true until every later page was on screen", () => {
    expect(isAhead(0, "ab")).toBe(true);
    expect(isAhead(1, "abcd")).toBe(true);
    expect(isAhead(2, "abcde")).toBe(false);
    expect(isAhead(0, "abcde")).toBe(false);
  });

  it("ignores pages skipped on the way to a later one", () => {
    expect(isAhead(2, "abe")).toBe(false);
    expect(isAhead(0, "abe")).toBe(true);
  });

  it("counts a page answered without being opened as done", () => {
    expect(isAhead(0, "ab", "abcde")).toBe(false);
    expect(isAhead(0, "ab", "cd")).toBe(true);
  });
});
