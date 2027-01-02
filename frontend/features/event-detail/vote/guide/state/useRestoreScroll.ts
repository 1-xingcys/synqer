"use client";

import { useEffect, useRef, type RefObject } from "react";

/** Puts the page back on unmount, unless the whole page is being left. */
export function useRestoreScroll(pageRef: RefObject<HTMLElement | null>) {
  const startRef = useRef<number | null>(null);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    // Strict mode mounts twice, which is not a reason to restore.
    window.clearTimeout(timerRef.current);
    const start = (startRef.current ??= window.scrollY);
    const page = pageRef.current;
    return () => {
      // Waits for the guide to unlock the page.
      timerRef.current = window.setTimeout(() => {
        if (page?.isConnected) window.scrollTo({ top: start });
      });
    };
  }, [pageRef]);
}
