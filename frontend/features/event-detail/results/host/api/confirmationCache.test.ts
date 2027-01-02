import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { eventDetailKeys } from "@/hooks/useEventDetail";
import { hostedEventKeys } from "@/hooks/useHostedEventDetail";
import { myEventsKeys } from "@/hooks/useMyEvents";
import { refreshAfterConfirmation } from "./confirmationCache";

const eventId = "event-1";

describe("refreshAfterConfirmation", () => {
  let queryClient: QueryClient;

  const isStale = (queryKey: readonly unknown[]) =>
    queryClient.getQueryState(queryKey)?.isInvalidated;

  beforeEach(() => {
    queryClient = new QueryClient();
    queryClient.setQueryData(hostedEventKeys.detail(eventId), {});
    queryClient.setQueryData(eventDetailKeys.detail(eventId), {});
    queryClient.setQueryData(eventDetailKeys.detail("event-2"), {});
    queryClient.setQueryData(myEventsKeys.all, []);
  });

  it("refetches the host's results", () => {
    refreshAfterConfirmation(queryClient, eventId);

    expect(isStale(hostedEventKeys.detail(eventId))).toBe(true);
  });

  it("refetches the event, whose status decides the tabs and back button", () => {
    refreshAfterConfirmation(queryClient, eventId);

    expect(isStale(eventDetailKeys.detail(eventId))).toBe(true);
    expect(isStale(eventDetailKeys.detail("event-2"))).toBe(false);
  });

  it("refetches the my-events list, which groups events by status", () => {
    refreshAfterConfirmation(queryClient, eventId);

    expect(isStale(myEventsKeys.all)).toBe(true);
  });
});
