import {
  hashKey,
  type Query,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { ApiError } from "@/lib/api/apiClient";

function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

/** Retry once, except on a 401: only a login can turn that into a success. */
export function shouldRetryQuery(failureCount: number, error: Error): boolean {
  return !isUnauthorized(error) && failureCount < 1;
}

/** `meta` for a query sent without credentials, which a login cannot affect. */
export const PUBLIC_QUERY_META = { isPublic: true };

/** Whether a query was sent, or may have been sent, without the session cookie. */
function ranWithoutSession({ state, meta }: Query): boolean {
  if (meta?.isPublic) return false;

  const wasRejected = isUnauthorized(state.error);
  const isFirstLoadInFlight =
    state.status === "pending" && state.fetchStatus === "fetching";

  return wasRejected || isFirstLoadInFlight;
}

/**
 * Reloads the queries a first LIFF entry fired before its login finished.
 * `sessionKey` is the query doing the login, which must not restart itself.
 */
export function refetchAfterLogin(
  queryClient: QueryClient,
  sessionKey: QueryKey,
): void {
  const sessionHash = hashKey(sessionKey);

  // Listed before resetting: a reset clears the 401 that identifies them, and
  // resetQueries checks its predicate again afterwards to decide what to refetch.
  const queriesToReload = queryClient
    .getQueryCache()
    .getAll()
    .filter((query) => query.queryHash !== sessionHash)
    .filter(ranWithoutSession);

  void queryClient.resetQueries({
    predicate: (query) => queriesToReload.includes(query),
  });
}
