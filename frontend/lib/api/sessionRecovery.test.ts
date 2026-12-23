import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { ApiError } from "./apiClient";
import {
  PUBLIC_QUERY_META,
  refetchAfterLogin,
  shouldRetryQuery,
} from "./sessionRecovery";

const unauthorized = () => new ApiError("Not authenticated", 401);
const authKey = ["auth", "me"];

/** Let every already-scheduled microtask and timer callback run. */
function flush(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("shouldRetryQuery", () => {
  it("never retries a 401, which only a login can fix", () => {
    expect(shouldRetryQuery(0, unauthorized())).toBe(false);
  });

  it("retries any other failure once", () => {
    expect(shouldRetryQuery(0, new ApiError("Oops", 500))).toBe(true);
    expect(shouldRetryQuery(0, new Error("Network down"))).toBe(true);
    expect(shouldRetryQuery(1, new Error("Network down"))).toBe(false);
  });
});

describe("refetchAfterLogin", () => {
  let queryClient: QueryClient;
  let unsubscribes: Array<() => void>;

  function observe(queryKey: string[], queryFn: () => Promise<string>) {
    const observer = new QueryObserver(queryClient, { queryKey, queryFn });
    unsubscribes.push(observer.subscribe(() => undefined));
    return observer;
  }

  beforeEach(() => {
    unsubscribes = [];
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  });

  afterEach(() => {
    unsubscribes.forEach((unsubscribe) => unsubscribe());
    queryClient.clear();
  });

  it("reloads a query that was rejected for lack of a session", async () => {
    let signedIn = false;
    const observer = observe(["event"], () =>
      signedIn ? Promise.resolve("event") : Promise.reject(unauthorized()),
    );
    await flush();
    expect(observer.getCurrentResult().status).toBe("error");

    signedIn = true;
    refetchAfterLogin(queryClient, authKey);
    // Back to loading at once, so the page shows a skeleton, not an error.
    expect(observer.getCurrentResult().isLoading).toBe(true);

    await flush();
    expect(observer.getCurrentResult().data).toBe("event");
  });

  it("restarts a request that left before the session existed", async () => {
    let calls = 0;
    const observer = observe(["event"], () => {
      calls += 1;
      return calls === 1
        ? new Promise<string>((_, reject) =>
            setTimeout(() => reject(unauthorized()), 5),
          )
        : Promise.resolve("event");
    });

    refetchAfterLogin(queryClient, authKey);
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(observer.getCurrentResult().data).toBe("event");
  });

  it("does not restart a public request that is still in flight", async () => {
    let calls = 0;
    const observer = new QueryObserver(queryClient, {
      queryKey: ["public"],
      queryFn: async () => {
        calls += 1;
        await flush();
        return "public event";
      },
      meta: PUBLIC_QUERY_META,
    });
    unsubscribes.push(observer.subscribe(() => undefined));

    refetchAfterLogin(queryClient, authKey);
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(calls).toBe(1);
    expect(observer.getCurrentResult().data).toBe("public event");
  });

  it("leaves loaded data and unrelated failures alone", async () => {
    const calls = { loaded: 0, missing: 0 };
    observe(["loaded"], () => {
      calls.loaded += 1;
      return Promise.resolve("ok");
    });
    observe(["missing"], () => {
      calls.missing += 1;
      return Promise.reject(new ApiError("Not found", 404));
    });
    await flush();

    refetchAfterLogin(queryClient, authKey);
    await flush();

    expect(calls).toEqual({ loaded: 1, missing: 1 });
  });

  it("can be called from inside the session query without restarting it", async () => {
    let calls = 0;
    const observer = observe(authKey, async () => {
      calls += 1;
      await flush();
      refetchAfterLogin(queryClient, authKey);
      return "user";
    });
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(calls).toBe(1);
    expect(observer.getCurrentResult().data).toBe("user");
  });
});
