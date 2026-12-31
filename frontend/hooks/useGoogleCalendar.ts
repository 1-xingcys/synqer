import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/apiClient";
import type { GoogleCalendarEvent } from "@/types/googleCalendar";

const API_BASE_URL = process.env.NEXT_PUBLIC_API;

interface ConflictingSlots {
  calendarEvents: GoogleCalendarEvent[];
  conflictingSlotIds: string[];
}

interface ConnectionStatus {
  connected: boolean;
  googleEmail?: string;
  connectedAt?: string;
}

const googleCalendarKeys = {
  status: ["googleCalendar", "status"] as const,
};

// A 401 means signed out or not connected, not an error.
async function fetchStatus(): Promise<ConnectionStatus> {
  const res = await apiFetch("/google-calendar/status");

  if (!res.ok) {
    if (res.status === 401) {
      return { connected: false };
    }
    throw new Error("Failed to fetch status");
  }

  return (await res.json()) as ConnectionStatus;
}

export function useGoogleCalendar() {
  const queryClient = useQueryClient();

  const statusQuery = useQuery({
    queryKey: googleCalendarKeys.status,
    queryFn: fetchStatus,
  });

  const disconnectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiFetch("/google-calendar/disconnect", {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error("Failed to disconnect");
      }
    },
    onSuccess: () => {
      queryClient.setQueryData<ConnectionStatus>(googleCalendarKeys.status, {
        connected: false,
      });
    },
  });

  // Sends the browser to OAuth, so this is not a data request.
  const connect = useCallback((redirectPath?: string) => {
    const currentPath = redirectPath || window.location.pathname;
    window.location.href = `${API_BASE_URL}/google-calendar/connect?redirect=${encodeURIComponent(currentPath)}`;
  }, []);

  // Failures surface through `error`, so the rejection is swallowed for callers
  // that do not await.
  const disconnect = useCallback(async () => {
    try {
      await disconnectMutation.mutateAsync();
    } catch {
      // Already exposed as `error`.
    }
  }, [disconnectMutation]);

  // Null on 400 or 401: not connected, or the token expired.
  const getConflictingSlots = useCallback(
    async (eventId: string): Promise<ConflictingSlots | null> => {
      try {
        const res = await apiFetch(
          `/google-calendar/events/${eventId}/conflicts`,
        );

        if (!res.ok) {
          if (res.status === 400 || res.status === 401) {
            return null;
          }
          throw new Error("Failed to fetch conflicts");
        }

        return (await res.json()) as ConflictingSlots;
      } catch (err) {
        console.error("Error fetching calendar conflicts:", err);
        return null;
      }
    },
    [],
  );

  const error =
    statusQuery.error instanceof Error
      ? statusQuery.error.message
      : disconnectMutation.error instanceof Error
        ? disconnectMutation.error.message
        : null;

  return {
    status: statusQuery.data ?? null,
    loading: statusQuery.isLoading || disconnectMutation.isPending,
    error,
    connect,
    disconnect,
    getConflictingSlots,
  };
}
