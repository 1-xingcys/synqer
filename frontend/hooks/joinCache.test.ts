import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { eventDetailKeys } from "@/hooks/useEventDetail";
import { myEventsKeys } from "@/hooks/useMyEvents";
import { invalidateAfterJoin } from "./joinCache";

const eventId = "event-1";

describe("invalidateAfterJoin", () => {
  let queryClient: QueryClient;

  const isStale = (queryKey: readonly unknown[]) =>
    queryClient.getQueryState(queryKey)?.isInvalidated;

  beforeEach(() => {
    queryClient = new QueryClient();
    queryClient.setQueryData(myEventsKeys.all, []);
    queryClient.setQueryData(eventDetailKeys.detail(eventId), {});
  });

  it("marks the event and the my-events list stale for a new participant", () => {
    invalidateAfterJoin(queryClient, eventId, { alreadyJoined: false });

    expect(isStale(eventDetailKeys.detail(eventId))).toBe(true);
    expect(isStale(myEventsKeys.all)).toBe(true);
  });

  it("keeps the my-events list for someone who was already in", () => {
    invalidateAfterJoin(queryClient, eventId, { alreadyJoined: true });

    expect(isStale(eventDetailKeys.detail(eventId))).toBe(true);
    expect(isStale(myEventsKeys.all)).toBe(false);
  });
});
