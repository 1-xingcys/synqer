import type { QueryClient } from "@tanstack/react-query";
import { eventDetailKeys } from "@/hooks/useEventDetail";
import { hostedEventKeys } from "@/hooks/useHostedEventDetail";
import { myEventsKeys } from "@/hooks/useMyEvents";

/**
 * Refetches what confirming the event times changed: the times, and the status
 * that the tabs, the back button and the sidebar read from the other two.
 */
export function refreshAfterConfirmation(
  queryClient: QueryClient,
  eventId: string,
): void {
  void queryClient.invalidateQueries({
    queryKey: hostedEventKeys.detail(eventId),
  });
  void queryClient.invalidateQueries({
    queryKey: eventDetailKeys.detail(eventId),
  });
  void queryClient.invalidateQueries({ queryKey: myEventsKeys.all });
}
