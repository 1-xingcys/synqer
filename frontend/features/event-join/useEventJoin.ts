"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "@/i18n/routing";
import { apiFetchJson } from "@/lib/api/apiClient";
import { PUBLIC_QUERY_META } from "@/lib/api/sessionRecovery";
import { useAuth } from "@/hooks/useAuth";
import { useAutoJoinEvent } from "@/hooks/useAutoJoinEvent";
import type { operations } from "@/generated/openapi";
import { normalizeEventPublicInfoResponse } from "@/lib/event/event-normalizers";
import { eventJoinKeys } from "./queryKeys";
import { postJoinRedirectPath } from "./autoJoin";

type EventPublicInfoResponse =
  operations["EventCoreController_getEventPublicInfo"]["responses"][200]["content"]["application/json"];
export type EventPublicInfo = ReturnType<
  typeof normalizeEventPublicInfoResponse
>;

export interface UseEventJoinResult {
  eventInfo: EventPublicInfo | null;
  loading: boolean;
  /** Failure loading the event itself; not recoverable by retrying the join. */
  error: string | null;
  joinError: string | null;
  retryJoin: () => void;
}

async function fetchEventPublicInfo(
  eventId: string,
): Promise<EventPublicInfoResponse> {
  return apiFetchJson<EventPublicInfoResponse>(`/events/${eventId}/public`, {
    credentials: "omit",
  });
}

/**
 * Backs the bare event link: resolves the event, enrols whoever opened it and
 * reports what the page should show while that happens.
 */
export function useEventJoin(eventId: string): UseEventJoinResult {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();

  const eventQuery = useQuery({
    queryKey: eventJoinKeys.public(eventId),
    queryFn: () => fetchEventPublicInfo(eventId),
    select: normalizeEventPublicInfoResponse,
    enabled: !!eventId,
    meta: PUBLIC_QUERY_META,
  });

  const eventInfo = eventQuery.data ?? null;

  const status = eventInfo?.status;
  const onJoined = useCallback(() => {
    if (!status) return;
    router.replace(postJoinRedirectPath(eventId, status));
  }, [eventId, router, status]);

  const { joinError, retryJoin } = useAutoJoinEvent(eventId, {
    // Existing participants are not filtered out: joining is idempotent, so
    // checking first would only add a round trip.
    enabled: isAuthenticated && !!eventInfo && !eventInfo.isDeleted,
    onJoined,
  });

  return {
    eventInfo,
    loading: authLoading || eventQuery.isLoading,
    error: eventQuery.error?.message ?? null,
    joinError,
    retryJoin,
  };
}
