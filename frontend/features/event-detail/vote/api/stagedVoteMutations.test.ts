import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  eventDetailKeys,
  type EventDetailResponse,
} from "@/hooks/useEventDetail";
import { hostedEventKeys } from "@/hooks/useHostedEventDetail";
import { VoteMode } from "@/types/event";
import {
  createPatchStagedVotesMutationOptions,
  refreshAfterCommit,
  requestEventDetailResync,
  resyncEventDetailWhenSettled,
  stagedVoteMutationKey,
  stagedVoteMutationScope,
  type PatchStagedVotesVariables,
} from "./stagedVoteMutations";
import { patchStagedVotesApi } from "./votingApi";

jest.mock("./votingApi", () => ({
  patchStagedVotesApi: jest.fn(),
  commitStagedVotesApi: jest.fn(),
}));

const patchStagedVotesApiMock = jest.mocked(patchStagedVotesApi);

const eventId = "event-1";
const currentUserId = "user-1";

type PatchResponse = Awaited<ReturnType<typeof patchStagedVotesApi>>;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

/** Let every already-scheduled microtask and timer callback run. */
function flush(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function seedEventDetail(queryClient: QueryClient) {
  queryClient.setQueryData(eventDetailKeys.detail(eventId), {
    slots: [{ id: "slot-1" }, { id: "slot-2" }, { id: "slot-3" }],
    votes: [],
    stagedVote: null,
    expectedParticipants: [{ userId: currentUserId, hasVoted: false }],
  } as unknown as EventDetailResponse);
}

function fire(
  queryClient: QueryClient,
  variables: PatchStagedVotesVariables,
  onSaveFailed: () => void = () => undefined,
) {
  const observer = new MutationObserver(
    queryClient,
    createPatchStagedVotesMutationOptions({
      eventId,
      currentUserId,
      queryClient,
      onSaveFailed,
    }),
  );
  // The mutation's own onError handles the failure path; this only keeps an
  // unhandled rejection out of the test run.
  void observer.mutate(variables).catch(() => undefined);
}

const addSlot = (slotId: string): PatchStagedVotesVariables => ({
  addSlotIds: [slotId],
  removeSlotIds: [],
  voteMode: VoteMode.AVAILABLE,
});

describe("createPatchStagedVotesMutationOptions", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    seedEventDetail(queryClient);
  });

  it("holds the second patch until the first one has landed", async () => {
    const first = deferred<PatchResponse>();
    const second = deferred<PatchResponse>();
    patchStagedVotesApiMock
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    fire(queryClient, addSlot("slot-1"));
    fire(queryClient, addSlot("slot-2"));
    await flush();

    // Both drafts are already on screen, but only one request is on the wire:
    // two overlapping PATCHes would both read the same draft server-side, and
    // the later write would drop the earlier one's slots.
    expect(patchStagedVotesApiMock).toHaveBeenCalledTimes(1);

    first.resolve({ success: true, stagedSlotCount: 1 });
    await flush();

    expect(patchStagedVotesApiMock).toHaveBeenCalledTimes(2);

    second.resolve({ success: true, stagedSlotCount: 2 });
    await flush();
  });

  it("does not refetch when every patch succeeds", async () => {
    const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
    patchStagedVotesApiMock.mockResolvedValue({
      success: true,
      stagedSlotCount: 1,
    });

    fire(queryClient, addSlot("slot-1"));
    fire(queryClient, addSlot("slot-2"));
    await flush();

    expect(patchStagedVotesApiMock).toHaveBeenCalledTimes(2);
    expect(invalidateSpy).not.toHaveBeenCalled();
  });

  it("refetches once after the burst when an earlier patch failed", async () => {
    const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
    const second = deferred<PatchResponse>();
    patchStagedVotesApiMock
      .mockRejectedValueOnce(new Error("network"))
      .mockReturnValueOnce(second.promise);

    fire(queryClient, addSlot("slot-1"));
    fire(queryClient, addSlot("slot-2"));
    await flush();

    // Refetching here would race the queued patch and paint the pre-write
    // server state over the grid for a round trip.
    expect(patchStagedVotesApiMock).toHaveBeenCalledTimes(2);
    expect(invalidateSpy).not.toHaveBeenCalled();

    // The rollback also wiped the second patch off the grid, so its success
    // still has to trigger the resync.
    second.resolve({ success: true, stagedSlotCount: 1 });
    await flush();

    expect(invalidateSpy).toHaveBeenCalledTimes(1);

    patchStagedVotesApiMock.mockResolvedValueOnce({
      success: true,
      stagedSlotCount: 2,
    });
    fire(queryClient, addSlot("slot-3"));
    await flush();

    expect(invalidateSpy).toHaveBeenCalledTimes(1);
  });

  it("undoes a change that was not saved and reports it once", async () => {
    const onSaveFailed = jest.fn();
    patchStagedVotesApiMock
      .mockResolvedValueOnce({ success: true, stagedSlotCount: 1 })
      .mockRejectedValueOnce(new Error("network"));

    fire(queryClient, addSlot("slot-1"), onSaveFailed);
    await flush();
    expect(onSaveFailed).not.toHaveBeenCalled();

    fire(queryClient, addSlot("slot-2"), onSaveFailed);
    await flush();

    expect(onSaveFailed).toHaveBeenCalledTimes(1);
    const data = queryClient.getQueryData<EventDetailResponse>(
      eventDetailKeys.detail(eventId),
    );
    expect(data?.stagedVote?.slotIds).toEqual(["slot-1"]);
  });

  it("refetches when the patch cancelled a fetch in flight", async () => {
    const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
    void queryClient
      .fetchQuery({
        queryKey: eventDetailKeys.detail(eventId),
        queryFn: () => new Promise<EventDetailResponse>(() => undefined),
      })
      .catch(() => undefined);
    patchStagedVotesApiMock.mockResolvedValue({
      success: true,
      stagedSlotCount: 1,
    });

    fire(queryClient, addSlot("slot-1"));
    await flush();

    expect(invalidateSpy).toHaveBeenCalledTimes(1);
  });

  it("keeps a commit's refetch when a patch is queued behind it", async () => {
    const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
    patchStagedVotesApiMock.mockResolvedValue({
      success: true,
      stagedSlotCount: 1,
    });
    const commitObserver = new MutationObserver(queryClient, {
      mutationKey: stagedVoteMutationKey(eventId),
      scope: stagedVoteMutationScope(eventId),
      mutationFn: () => Promise.resolve({ success: true, committedSlots: 1 }),
      onSettled: () => {
        requestEventDetailResync(queryClient, eventId);
        resyncEventDetailWhenSettled(queryClient, eventId);
      },
    });

    void commitObserver.mutate(undefined);
    fire(queryClient, addSlot("slot-2"));
    await flush();

    expect(invalidateSpy).toHaveBeenCalledTimes(1);
  });

  it("runs a commit fired mid-burst after every queued patch", async () => {
    // This is what lets the confirm button stay enabled while cell edits are
    // still going out: the queue, not a disabled attribute, is what stops a
    // commit from overtaking a draft the server has not received yet.
    const order: string[] = [];
    const first = deferred<PatchResponse>();
    const second = deferred<PatchResponse>();
    patchStagedVotesApiMock.mockImplementation(() => {
      order.push("patch");
      return order.filter((entry) => entry === "patch").length === 1
        ? first.promise
        : second.promise;
    });

    const commitDone = deferred<{ success: boolean; committedSlots: number }>();
    const commitObserver = new MutationObserver(queryClient, {
      mutationKey: stagedVoteMutationKey(eventId),
      scope: stagedVoteMutationScope(eventId),
      mutationFn: async () => {
        order.push("commit");
        return commitDone.promise;
      },
    });

    fire(queryClient, addSlot("slot-1"));
    fire(queryClient, addSlot("slot-2"));
    void commitObserver.mutate(undefined).catch(() => undefined);
    await flush();

    expect(order).toEqual(["patch"]);

    first.resolve({ success: true, stagedSlotCount: 1 });
    await flush();
    second.resolve({ success: true, stagedSlotCount: 2 });
    await flush();

    expect(order).toEqual(["patch", "patch", "commit"]);

    commitDone.resolve({ success: true, committedSlots: 2 });
    await flush();
  });

  describe("when a first-time voter switches modes", () => {
    const patchDrafts = async (...patches: PatchStagedVotesVariables[]) => {
      patchStagedVotesApiMock.mockResolvedValue({
        success: true,
        stagedSlotCount: 0,
      });
      patches.forEach((patch) => fire(queryClient, patch));
      await flush();
      return queryClient.getQueryData<EventDetailResponse>(
        eventDetailKeys.detail(eventId),
      )?.stagedVote;
    };
    const inUnavailableMode = (
      patch: Partial<PatchStagedVotesVariables>,
    ): PatchStagedVotesVariables => ({
      addSlotIds: [],
      removeSlotIds: [],
      ...patch,
      voteMode: VoteMode.UNAVAILABLE,
    });

    it("keeps a draft that marks every slot unavailable", async () => {
      const draft = await patchDrafts(
        addSlot("slot-1"),
        inUnavailableMode({ removeSlotIds: ["slot-1"] }),
      );
      expect(draft).toMatchObject({ slotIds: [] });
    });

    it("keeps a draft that marks every slot available", async () => {
      const draft = await patchDrafts(
        inUnavailableMode({ removeSlotIds: ["slot-1"] }),
        addSlot("slot-1"),
      );
      expect(draft).toMatchObject({ slotIds: ["slot-1", "slot-2", "slot-3"] });
    });

    it("drops the draft once nothing is marked in the new mode", async () => {
      const draft = await patchDrafts(
        addSlot("slot-1"),
        inUnavailableMode({ addSlotIds: ["slot-2", "slot-3"] }),
      );
      expect(draft).toBeNull();
    });
  });

  it("stacks a queued patch on the draft of the one in flight", async () => {
    const first = deferred<PatchResponse>();
    const second = deferred<PatchResponse>();
    patchStagedVotesApiMock
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    fire(queryClient, addSlot("slot-1"));
    fire(queryClient, addSlot("slot-2"));
    await flush();

    const data = queryClient.getQueryData<EventDetailResponse>(
      eventDetailKeys.detail(eventId),
    );
    expect(data?.stagedVote?.slotIds).toEqual(["slot-1", "slot-2"]);

    first.resolve({ success: true, stagedSlotCount: 1 });
    second.resolve({ success: true, stagedSlotCount: 2 });
    await flush();
  });
});

describe("refreshAfterCommit", () => {
  const hostedKey = hostedEventKeys.detail(eventId);
  const newClient = () =>
    new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
    });

  it("has the host's results up to date before they are opened again", async () => {
    const queryClient = newClient();
    const fetchHosted = jest
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce("before the vote")
      .mockResolvedValueOnce("after the vote");
    await queryClient.fetchQuery({
      queryKey: hostedKey,
      queryFn: fetchHosted,
    });

    refreshAfterCommit(queryClient, eventId);
    await flush();

    expect(queryClient.getQueryData(hostedKey)).toBe("after the vote");
  });

  it("does not load the host's results for someone who never opened them", async () => {
    const queryClient = newClient();

    refreshAfterCommit(queryClient, eventId);
    await flush();

    expect(queryClient.getQueryCache().find({ queryKey: hostedKey })).toBe(
      undefined,
    );
  });

  it("still refetches the event itself", () => {
    const queryClient = newClient();
    seedEventDetail(queryClient);

    refreshAfterCommit(queryClient, eventId);

    expect(
      queryClient.getQueryState(eventDetailKeys.detail(eventId))?.isInvalidated,
    ).toBe(true);
  });
});
