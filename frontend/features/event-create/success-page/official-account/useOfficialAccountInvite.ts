"use client";

import { useEffect, useRef, useState } from "react";
import { useLiffContext } from "@/contexts/LiffContext";
import {
  addOfficialAccount,
  AddFriendResult,
  canAddOfficialAccount,
} from "@/lib/line/friendship";

// The invite is already sent by now, so a slow answer must not hold them here.
const MAX_WAIT_MS = 1000;

export type InviteStatus = "hidden" | "open" | "failed" | "added";

/**
 * Inviting a host who is not a friend of the official account to add it. The
 * check starts with the page, so the answer is ready once they have shared.
 */
export function useOfficialAccountInvite() {
  const { isInClient, isInitialized } = useLiffContext();
  const [status, setStatus] = useState<InviteStatus>("hidden");
  const canAdd = useRef<Promise<boolean>>(Promise.resolve(false));

  useEffect(() => {
    if (isInClient && isInitialized) canAdd.current = canAddOfficialAccount();
  }, [isInClient, isInitialized]);

  /** Returns whether the invite is now showing. */
  const openIfNeeded = async (): Promise<boolean> => {
    const isNeeded = await Promise.race([
      canAdd.current,
      new Promise<false>((resolve) =>
        setTimeout(() => resolve(false), MAX_WAIT_MS),
      ),
    ]);
    if (isNeeded) setStatus("open");
    return isNeeded;
  };

  const add = async () => {
    setStatus("open");
    const result = await addOfficialAccount();
    if (result === AddFriendResult.Added) setStatus("added");
    if (result === AddFriendResult.Failed) setStatus("failed");
  };

  return { status, openIfNeeded, add };
}
