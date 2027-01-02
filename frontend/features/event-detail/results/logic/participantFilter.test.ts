import { describe, expect, it } from "@jest/globals";
import {
  isSameFilter,
  toggleAll,
  toggleRequired,
  toggleSelected,
} from "./participantFilter";

const filter = (selected: string[], required: string[] = []) => ({
  selected: new Set(selected),
  required: new Set(required),
});

describe("toggleSelected", () => {
  it("adds and removes one person", () => {
    expect(toggleSelected(filter(["ann"]), "bob")).toEqual(
      filter(["ann", "bob"]),
    );
    expect(toggleSelected(filter(["ann", "bob"]), "bob")).toEqual(
      filter(["ann"]),
    );
  });

  it("no longer requires someone who is left out", () => {
    expect(
      toggleSelected(filter(["ann", "bob"], ["ann", "bob"]), "bob"),
    ).toEqual(filter(["ann"], ["ann"]));
  });
});

describe("toggleRequired", () => {
  it("selects the person it requires", () => {
    expect(toggleRequired(filter(["ann"]), "bob")).toEqual(
      filter(["ann", "bob"], ["bob"]),
    );
  });

  it("keeps someone selected when they are no longer required", () => {
    expect(toggleRequired(filter(["ann", "bob"], ["bob"]), "bob")).toEqual(
      filter(["ann", "bob"]),
    );
  });
});

describe("toggleAll", () => {
  const everyone = ["ann", "bob"];

  it("selects everyone and keeps who is required", () => {
    expect(toggleAll(filter(["ann"], ["ann"]), everyone)).toEqual(
      filter(everyone, ["ann"]),
    );
  });

  it("requires nobody once everyone is left out", () => {
    expect(toggleAll(filter(everyone, ["ann"]), everyone)).toEqual(filter([]));
  });
});

describe("isSameFilter", () => {
  it("compares both who is selected and who is required", () => {
    const before = filter(["ann", "bob"], ["ann"]);
    expect(isSameFilter(before, filter(["bob", "ann"], ["ann"]))).toBe(true);
    expect(isSameFilter(before, filter(["ann", "bob"], ["bob"]))).toBe(false);
    expect(isSameFilter(before, filter(["ann", "cat"], ["ann"]))).toBe(false);
  });
});
