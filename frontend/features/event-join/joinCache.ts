import type { QueryClient } from "@tanstack/react-query";
import { eventDetailKeys } from "@/hooks/useEventDetail";
import { myEventsKeys } from "@/hooks/useMyEvents";

/**
 * Marks what a join changed as stale. Not awaitable on purpose: the redirect
 * that follows a join must not wait for the slow my-events refetch.
 */
export function invalidateAfterJoin(
  queryClient: QueryClient,
  eventId: string,
  { alreadyJoined }: { alreadyJoined: boolean },
): void {
  void queryClient.invalidateQueries({
    queryKey: eventDetailKeys.detail(eventId),
  });

  if (!alreadyJoined) {
    void queryClient.invalidateQueries({ queryKey: myEventsKeys.all });
  }
}
