import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { apiFetchVoid } from "@/lib/api/apiClient";
import { createMarkVoteGuideSeenMutationOptions } from "./voteGuideMutation";

jest.mock("@/hooks/useAuth", () => ({ authKeys: { me: ["auth", "me"] } }));
jest.mock("@/lib/api/apiClient", () => ({ apiFetchVoid: jest.fn() }));

const mockFetch = jest.mocked(apiFetchVoid);
const key = ["auth", "me"];

function setup(user: object | null) {
  const queryClient = new QueryClient();
  queryClient.setQueryData(key, user);
  const observer = new MutationObserver(
    queryClient,
    createMarkVoteGuideSeenMutationOptions(queryClient),
  );
  return { queryClient, observer };
}

describe("marking the voting guide as seen", () => {
  beforeEach(() => mockFetch.mockReset());

  it("tells the server and updates the current user", async () => {
    mockFetch.mockResolvedValue(undefined);
    const { queryClient, observer } = setup({
      id: "user-1",
      hasSeenVoteGuide: false,
    });

    await observer.mutate();

    expect(mockFetch).toHaveBeenCalledWith("/users/me/vote-guide/seen", {
      method: "POST",
    });
    expect(queryClient.getQueryData(key)).toEqual({
      id: "user-1",
      hasSeenVoteGuide: true,
    });
  });

  it("does not open the guide again in this visit when saving fails", async () => {
    mockFetch.mockRejectedValue(new Error("offline"));
    const { queryClient, observer } = setup({
      id: "user-1",
      hasSeenVoteGuide: false,
    });

    await expect(observer.mutate()).rejects.toThrow("offline");

    expect(queryClient.getQueryData(key)).toMatchObject({
      hasSeenVoteGuide: true,
    });
  });

  it("leaves a signed-out session alone", async () => {
    mockFetch.mockResolvedValue(undefined);
    const { queryClient, observer } = setup(null);

    await observer.mutate();

    expect(queryClient.getQueryData(key)).toBeNull();
  });
});
