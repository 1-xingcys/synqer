import { describe, expect, it } from "@jest/globals";
import { postJoinRedirectPath } from "./autoJoin";
import { EventStatus } from "@/types/event";

describe("postJoinRedirectPath", () => {
  it("sends a joiner straight to the vote tab while voting is open", () => {
    expect(postJoinRedirectPath("evt_1", EventStatus.VOTING)).toBe(
      "/events/evt_1/vote",
    );
  });

  it("sends a joiner to the overview tab once voting has ended", () => {
    expect(postJoinRedirectPath("evt_1", EventStatus.VOTING_ENDED)).toBe(
      "/events/evt_1/overview",
    );
  });

  it("sends a joiner to the overview tab on a confirmed event", () => {
    expect(postJoinRedirectPath("evt_1", EventStatus.CONFIRMED)).toBe(
      "/events/evt_1/overview",
    );
  });

  it("sends a joiner to the overview tab on a completed event", () => {
    expect(postJoinRedirectPath("evt_1", EventStatus.COMPLETED)).toBe(
      "/events/evt_1/overview",
    );
  });
});
