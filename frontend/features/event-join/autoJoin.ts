import { EventStatus } from "@/types/event";
import { eventDetailPath } from "@/lib/routing/eventRoutes";

/** Where a fresh joiner lands: the vote grid while it is still useful to them. */
export function postJoinRedirectPath(
  eventId: string,
  status: EventStatus,
): string {
  return status === EventStatus.VOTING
    ? eventDetailPath(eventId, "vote")
    : eventDetailPath(eventId);
}
