import { mutationOptions, type QueryClient } from "@tanstack/react-query";
import { authKeys } from "@/hooks/useAuth";
import { apiFetchVoid } from "@/lib/api/apiClient";
import type { User } from "@/types/auth";

const GUIDES = {
  vote: {
    path: "/users/me/vote-guide/seen",
    seen: { hasSeenVoteGuide: true },
  },
  results: {
    path: "/users/me/results-guide/seen",
    seen: { hasSeenResultsGuide: true },
  },
} as const;

export type GuideName = keyof typeof GUIDES;

/**
 * Not rolled back on failure: the guide has been shown, so at worst it opens
 * once more on a later visit.
 */
export function createMarkGuideSeenMutationOptions(
  queryClient: QueryClient,
  guide: GuideName,
) {
  const { path, seen } = GUIDES[guide];
  return mutationOptions({
    mutationFn: () => apiFetchVoid(path, { method: "POST" }),
    onMutate: () => {
      queryClient.setQueryData<User | null>(authKeys.me, (user) =>
        user ? { ...user, ...seen } : user,
      );
    },
  });
}
