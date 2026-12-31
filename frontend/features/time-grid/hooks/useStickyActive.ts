"use client";

import { useEffect, useRef, useState } from "react";

/** Whether a sticky header has left its place. Put the ref right above it. */
export function useStickyActive() {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [isStickyActive, setIsStickyActive] = useState(false);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsStickyActive(
          !entry.isIntersecting && entry.boundingClientRect.top < 0,
        );
      },
      { threshold: [0, 1] },
    );

    observer.observe(sentinel);
    return () => {
      observer.disconnect();
      setIsStickyActive(false);
    };
  }, []);

  return { sentinelRef, isStickyActive };
}
