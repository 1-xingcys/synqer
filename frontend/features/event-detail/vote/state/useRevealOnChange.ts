"use client";

import { useEffect, useRef } from "react";

/** Ends with the notice that sweeps over the instruction. */
const REVEAL_MS = 1100;
const MASK = "linear-gradient(to right, #000 40%, rgb(0 0 0 / 0.12) 60%)";

/** Reveals the element from the left when the value changes, not at first. */
export function useRevealOnChange(value: string) {
  const ref = useRef<HTMLDivElement>(null);
  const previousRef = useRef(value);

  useEffect(() => {
    if (previousRef.current === value) return;
    previousRef.current = value;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Unclipped, since the time labels stick out of the element.
    const mask = {
      maskImage: MASK,
      maskSize: "300% 100%",
      maskClip: "no-clip",
    };
    ref.current?.animate(
      [
        { ...mask, maskPosition: "100% 0" },
        { ...mask, maskPosition: "0% 0" },
      ],
      { duration: REVEAL_MS, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
    );
  }, [value]);

  return ref;
}
