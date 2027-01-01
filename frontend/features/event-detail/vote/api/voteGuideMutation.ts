import { mutationOptions, type QueryClient } from "@tanstack/react-query";
import { authKeys } from "@/hooks/useAuth";
import { apiFetchVoid } from "@/lib/api/apiClient";
import type { User } from "@/types/auth";

/**
 * Not rolled back on failure: the guide has been shown, so at worst it opens
 * once more on a later visit.
 */
export function createMarkVoteGuideSeenMutationOptions(
  queryClient: QueryClient,
) {
  return mutationOptions({
    mutationFn: () =>
      apiFetchVoid("/users/me/vote-guide/seen", { method: "POST" }),
    onMutate: () => {
      queryClient.setQueryData<User | null>(authKeys.me, (user) =>
        user ? { ...user, hasSeenVoteGuide: true } : user,
      );
    },
  });
}
