import type { Liff } from "@line/liff";
import { getLiff } from "./liff";

export const AddFriendResult = {
  Added: "added",
  NotAdded: "not-added",
  Failed: "failed",
} as const;
export type AddFriendResult =
  (typeof AddFriendResult)[keyof typeof AddFriendResult];

// What liff.requestFriendship() rejects with when the person backs out.
const CANCELLED_CODE = "UNAUTHORIZED";

/** Someone who blocked the account counts as not a friend. */
async function isFriend(liff: Liff): Promise<boolean> {
  return (await liff.getFriendship()).friendFlag;
}

/**
 * Whether this person could add the official account right now: not a friend
 * yet, and LINE can show its add-friend window here. Any doubt is a no.
 */
export async function canAddOfficialAccount(): Promise<boolean> {
  const liff = await getLiff();

  try {
    if (!liff?.isInClient() || !liff.isApiAvailable("requestFriendship")) {
      return false;
    }
    return !(await isFriend(liff));
  } catch (error) {
    console.error("Failed to check the LINE friendship:", error);
    return false;
  }
}

/** Opens LINE's add-friend window and waits for it to close. */
export async function addOfficialAccount(): Promise<AddFriendResult> {
  const liff = await getLiff();
  if (!liff) return AddFriendResult.Failed;

  try {
    await liff.requestFriendship();
  } catch (error) {
    if ((error as { code?: string }).code === CANCELLED_CODE) {
      return AddFriendResult.NotAdded;
    }
    console.error("Failed to open LINE's add-friend window:", error);
    return AddFriendResult.Failed;
  }

  try {
    // Closing the window resolves just like adding the account does, so ask.
    return (await isFriend(liff))
      ? AddFriendResult.Added
      : AddFriendResult.NotAdded;
  } catch (error) {
    console.error("Failed to check the LINE friendship:", error);
    return AddFriendResult.NotAdded;
  }
}
