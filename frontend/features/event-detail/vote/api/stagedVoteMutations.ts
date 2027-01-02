"use client";

import type { QueryClient, UseMutationOptions } from "@tanstack/react-query";
import { eventDetailKeys, EventDetailResponse } from "@/hooks/useEventDetail";
import { hostedEventKeys } from "@/hooks/useHostedEventDetail";
import { hasUserVoted } from "@/lib/event/votes";
import { updateSlotDraft } from "@/lib/event/slotDraft";
import { VoteMode } from "@/types/event";
import { getSavedAvailableSlotIds } from "../logic/selection";
import { patchStagedVotesApi } from "./votingApi";

export interface PatchStagedVotesVariables {
  addSlotIds: string[];
  removeSlotIds: string[];
  voteMode: VoteMode;
}

interface PatchStagedVotesContext {
  previousData: EventDetailResponse | undefined;
}

type PatchStagedVotesResponse = Awaited<ReturnType<typeof patchStagedVotesApi>>;

/**
 * One key for every staged-vote mutation of an event, so a settling mutation
 * can tell whether a sibling is still queued behind it.
 */
export const stagedVoteMutationKey = (eventId: string) =>
  ["stagedVote", eventId] as const;

/**
 * One scope for every staged-vote mutation of an event.
 *
 * React Query runs same-scope mutations one at a time. `onMutate` still fires
 * the moment the cell is clicked, so the grid stays instant — only the request
 * waits. Two PATCHes in flight at once would each read the same draft on the
 * server, and the later write would drop the earlier one's slots.
 */
export const stagedVoteMutationScope = (eventId: string) => ({
  id: `stagedVote:${eventId}`,
});

/** Events whose cached detail may have drifted from the server. */
const pendingResyncs = new WeakMap<QueryClient, Set<string>>();

/** Ask for a refetch once the event's staged-vote mutations go quiet. */
export function requestEventDetailResync(
  queryClient: QueryClient,
  eventId: string,
): void {
  const eventIds = pendingResyncs.get(queryClient) ?? new Set<string>();
  eventIds.add(eventId);
  pendingResyncs.set(queryClient, eventIds);
}

/**
 * Run the requested refetch, if any, once the mutations have gone quiet.
 *
 * `onSettled` runs while its own mutation still counts as pending, so a count
 * above one means another one is queued behind it. Refetching then would race
 * that mutation's write and paint the pre-write server state over the grid
 * until the next round trip corrects it.
 */
export function resyncEventDetailWhenSettled(
  queryClient: QueryClient,
  eventId: string,
): void {
  if (
    queryClient.isMutating({ mutationKey: stagedVoteMutationKey(eventId) }) > 1
  ) {
    return;
  }

  const eventIds = pendingResyncs.get(queryClient);
  if (!eventIds?.has(eventId)) return;

  eventIds.delete(eventId);
  void queryClient.invalidateQueries({
    queryKey: eventDetailKeys.detail(eventId),
  });
}

/** Refetches what a commit changed, along with other people's votes. */
export function refreshAfterCommit(
  queryClient: QueryClient,
  eventId: string,
): void {
  requestEventDetailResync(queryClient, eventId);
  resyncEventDetailWhenSettled(queryClient, eventId);
  // Cached only for a host who has opened the results. Fetched right away, so
  // that going back to them does not show the old counts first.
  void queryClient.invalidateQueries({
    queryKey: hostedEventKeys.detail(eventId),
    refetchType: "all",
  });
}

function getCurrentUserCommittedSlots(
  data: EventDetailResponse,
  currentUserId: string,
): Set<string> {
  return new Set(
    data.votes
      .filter((vote) => vote.userId === currentUserId)
      .map((vote) => vote.slotId),
  );
}

export function createPatchStagedVotesMutationOptions({
  eventId,
  currentUserId,
  queryClient,
  onSaveFailed,
}: {
  eventId: string;
  currentUserId: string;
  queryClient: QueryClient;
  onSaveFailed: () => void;
}): UseMutationOptions<
  PatchStagedVotesResponse,
  Error,
  PatchStagedVotesVariables,
  PatchStagedVotesContext
> {
  return {
    mutationKey: stagedVoteMutationKey(eventId),
    scope: stagedVoteMutationScope(eventId),
    mutationFn: ({ addSlotIds, removeSlotIds, voteMode }) =>
      patchStagedVotesApi(eventId, addSlotIds, removeSlotIds, voteMode),
    onMutate: async ({ addSlotIds, removeSlotIds, voteMode }) => {
      const queryKey = eventDetailKeys.detail(eventId);
      // The fetch cancelled below still has to happen eventually.
      if (queryClient.isFetching({ queryKey }) > 0) {
        requestEventDetailResync(queryClient, eventId);
      }
      await queryClient.cancelQueries({ queryKey });

      const previousData = queryClient.getQueryData<EventDetailResponse>(
        eventDetailKeys.detail(eventId),
      );

      queryClient.setQueryData<EventDetailResponse>(
        eventDetailKeys.detail(eventId),
        (old) => {
          if (!old) return old;

          const allSlotIds = old.slots.map((slot) => slot.id);
          const hasVoted = hasUserVoted(
            old.expectedParticipants,
            currentUserId,
          );
          const savedSlotIds = getSavedAvailableSlotIds({
            hasVoted,
            committedSlotIds: getCurrentUserCommittedSlots(old, currentUserId),
            voteMode,
            allSlotIds,
          });
          // Before a first vote the mode decides what "unchanged" means, and it
          // can differ from the mode the draft was started in.
          const draft =
            old.stagedVote && !hasVoted
              ? { ...old.stagedVote, baselineSlotIds: [...savedSlotIds] }
              : old.stagedVote;

          return {
            ...old,
            stagedVote: updateSlotDraft({
              draft,
              savedSlotIds,
              addSlotIds,
              removeSlotIds,
              allSlotIds,
            }),
          };
        },
      );

      return { previousData };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(
          eventDetailKeys.detail(eventId),
          context.previousData,
        );
      }
      // The rollback also drops any patch queued behind this one.
      requestEventDetailResync(queryClient, eventId);
      onSaveFailed();
    },
    // On success the optimistic draft already matches the server.
    onSettled: () => resyncEventDetailWhenSettled(queryClient, eventId),
  };
}
