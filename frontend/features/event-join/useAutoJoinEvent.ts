"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiFetch } from "@/lib/api/apiClient";
import type { operations } from "@/generated/openapi";
import { invalidateAfterJoin } from "./joinCache";

type JoinEventResponse =
  operations["ParticipationController_joinEvent"]["responses"][200]["content"]["application/json"];

async function joinEvent(eventId: string): Promise<JoinEventResponse> {
  const response = await apiFetch(`/events/${eventId}/participation/join`, {
    method: "POST",
  });

  if (!response.ok) {
    const fallbackMessage = "Failed to join event";
    if (response.status >= 500) {
      throw new Error(fallbackMessage);
    }

    const payload = (await response.json().catch(() => undefined)) as
      | { message?: string }
      | undefined;
    throw new ApiError(
      payload?.message || fallbackMessage,
      response.status,
      payload,
    );
  }

  return response.json() as Promise<JoinEventResponse>;
}

export interface UseAutoJoinEventOptions {
  /**
   * Whether to join now. Requires a session, since the endpoint rejects anyone
   * without one, and an event that still exists.
   */
  enabled: boolean;
  /** Runs once the join has landed, including for an existing participant. */
  onJoined?: () => void;
}

export interface UseAutoJoinEventResult {
  joinError: string | null;
  retryJoin: () => void;
}

/**
 * Enrols the current user in an event they opened.
 *
 * Fires at most once per mount, and is safe for an existing participant. After
 * a failure it waits for retryJoin.
 */
export function useAutoJoinEvent(
  eventId: string,
  { enabled, onJoined }: UseAutoJoinEventOptions,
): UseAutoJoinEventResult {
  const queryClient = useQueryClient();
  const [joinError, setJoinError] = useState<string | null>(null);
  const attemptedRef = useRef(false);

  const { mutate: join } = useMutation({
    mutationFn: () => joinEvent(eventId),
    onSuccess: (result) => {
      invalidateAfterJoin(queryClient, eventId, result);
      onJoined?.();
    },
    onError: (error) => {
      setJoinError(
        error instanceof Error ? error.message : "Failed to join event",
      );
    },
  });

  const retryJoin = useCallback(() => {
    setJoinError(null);
    join();
  }, [join]);

  useEffect(() => {
    if (!enabled || attemptedRef.current) return;

    attemptedRef.current = true;
    join();
  }, [enabled, join]);

  return { joinError, retryJoin };
}
