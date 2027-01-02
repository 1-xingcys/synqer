import { describe, expect, it } from "@jest/globals";
import { findUnseenPage } from "./unseenPages";

const find = (currentPage: number, seen: string, selected = "") =>
  findUnseenPage({
    dates: ["a", "b", "c", "d", "e"],
    datesPerPage: 2,
    currentPage,
    seenDates: new Set(seen),
    hasSelection: (date) => selected.includes(date),
  });

describe("findUnseenPage", () => {
  it("leads through the pages until each was on screen", () => {
    expect(find(0, "ab")).toBe(1);
    expect(find(1, "abcd")).toBe(2);
    expect(find(2, "abcde")).toBeNull();
    expect(find(0, "abcde")).toBeNull();
  });

  it("goes back to a page skipped on the way to a later one", () => {
    expect(find(2, "abe")).toBe(1);
    expect(find(2, "cde")).toBe(0);
  });

  it("looks ahead before it goes back", () => {
    expect(find(1, "cd")).toBe(2);
  });

  it("counts a page answered without being opened as done", () => {
    expect(find(0, "ab", "cde")).toBeNull();
    expect(find(0, "ab", "cd")).toBe(2);
    expect(find(0, "ab", "d")).toBe(1);
  });
});
