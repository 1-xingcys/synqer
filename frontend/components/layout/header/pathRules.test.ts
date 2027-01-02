import { describe, expect, it } from "@jest/globals";
import { isCreateEventPath, isEventDetailPagePath } from "./pathRules";

describe("Header path rules", () => {
  it("returns true for hosted detail routes", () => {
    expect(isEventDetailPagePath("/hosted/event-123")).toBe(true);
    expect(isEventDetailPagePath("/hosted/event-123/participants")).toBe(true);
    expect(isEventDetailPagePath("/hosted/event-123/settings")).toBe(true);
  });

  it("returns true for joined detail routes", () => {
    expect(isEventDetailPagePath("/joined/event-123")).toBe(true);
    expect(isEventDetailPagePath("/joined/event-123/participants")).toBe(true);
    expect(isEventDetailPagePath("/joined/event-123/results")).toBe(true);
  });

  it("returns true for unified (/events) detail routes", () => {
    expect(isEventDetailPagePath("/events/event-123")).toBe(true);
    expect(isEventDetailPagePath("/events/event-123/overview")).toBe(true);
    expect(isEventDetailPagePath("/events/event-123/vote")).toBe(true);
    expect(isEventDetailPagePath("/events/event-123/results")).toBe(true);
    expect(isEventDetailPagePath("/events/event-123/participants")).toBe(true);
    expect(isEventDetailPagePath("/events/event-123/settings")).toBe(true);
  });

  it("returns false for hosted, joined, and unified overview/list routes", () => {
    expect(isEventDetailPagePath("/hosted")).toBe(false);
    expect(isEventDetailPagePath("/hosted/voting")).toBe(false);
    expect(isEventDetailPagePath("/hosted/completed")).toBe(false);
    expect(isEventDetailPagePath("/joined")).toBe(false);
    expect(isEventDetailPagePath("/joined/info")).toBe(false);
    expect(isEventDetailPagePath("/joined/voting-ended")).toBe(false);
    expect(isEventDetailPagePath("/joined/info/event-123")).toBe(false);
    expect(isEventDetailPagePath("/events/voting")).toBe(false);
    expect(isEventDetailPagePath("/events/voting-ended")).toBe(false);
    expect(isEventDetailPagePath("/events/confirmed")).toBe(false);
    expect(isEventDetailPagePath("/events/completed")).toBe(false);
  });

  it("recognises the create form and its success page only", () => {
    expect(isCreateEventPath("/new")).toBe(true);
    expect(isCreateEventPath("/new/success/event-123")).toBe(true);
    expect(isCreateEventPath("/events/voting")).toBe(false);
    expect(isCreateEventPath("/events/new")).toBe(false);
    expect(isCreateEventPath(null)).toBe(false);
  });
});
