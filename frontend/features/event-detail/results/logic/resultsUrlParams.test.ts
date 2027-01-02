import { describe, expect, it } from "@jest/globals";
import {
  parseGranularity,
  parseMode,
  parseSelectedParticipants,
  serializeSelectedParticipants,
  withDefaultParams,
} from "./resultsUrlParams";

describe("selected participants", () => {
  const ids = ["b", "a", "c"];

  it("selects everyone when the param is missing or says all", () => {
    expect(parseSelectedParticipants(null, ids)).toEqual(new Set(ids));
    expect(parseSelectedParticipants("all", ids)).toEqual(new Set(ids));
  });

  it("selects nobody when the param is empty", () => {
    expect(parseSelectedParticipants("", ids)).toEqual(new Set());
  });

  it("drops ids that are not participants", () => {
    expect(parseSelectedParticipants("a,,gone", ids)).toEqual(new Set(["a"]));
  });

  it("writes everyone as all, nobody as empty and the rest sorted", () => {
    expect(serializeSelectedParticipants(new Set(ids), 3)).toBe("all");
    expect(serializeSelectedParticipants(new Set(), 3)).toBe("");
    expect(serializeSelectedParticipants(new Set(["b", "a"]), 3)).toBe("a,b");
  });
});

describe("mode and granularity", () => {
  it("falls back when the param is missing or unknown", () => {
    expect(parseMode("unavailable")).toBe("unavailable");
    expect(parseMode("maybe")).toBe("available");
    expect(parseMode(null)).toBe("available");
    expect(parseGranularity("60", 30)).toBe(60);
    expect(parseGranularity("45", 30)).toBe(30);
    expect(parseGranularity(null, 15)).toBe(15);
  });
});

describe("withDefaultParams", () => {
  it("fills in what is missing and keeps the rest", () => {
    const current = new URLSearchParams("mode=unavailable&from=line");
    const next = withDefaultParams(current, {
      selected: "all",
      mode: "available",
    });
    expect(next?.toString()).toBe("mode=unavailable&from=line&selected=all");
    expect(current.has("selected")).toBe(false);
  });

  it("returns null when an empty selection is the only thing set", () => {
    expect(
      withDefaultParams(new URLSearchParams("selected="), { selected: "all" }),
    ).toBeNull();
  });
});
