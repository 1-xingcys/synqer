"use client";

import { useEffect, useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { HandFrame } from "../logic/handFrames";

/**
 * Plays the frames on repeat, or once when there is something to do after them.
 * Reduced motion holds one picture instead.
 */
export function useGestureDemo<Frame extends HandFrame>(
  frames: Frame[],
  onEnd?: () => void,
): Frame | null {
  const isStill = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [playing, setPlaying] = useState({ frames, index: 0 });
  const index = playing.frames === frames ? playing.index : 0;
  const frame = frames[index] ?? null;

  useEffect(() => {
    if (!frame) return;
    if (isStill) {
      onEnd?.();
      return;
    }
    if (frames.length === 1 && !onEnd) return;
    const timer = window.setTimeout(() => {
      const isLast = index === frames.length - 1;
      if (isLast && onEnd) onEnd();
      else setPlaying({ frames, index: isLast ? 0 : index + 1 });
    }, frame.durationMs);
    return () => window.clearTimeout(timer);
  }, [frame, frames, index, isStill, onEnd]);

  if (!isStill) return frame;
  return (
    frames.findLast(
      ({ gesture, isPressed }) => gesture === "drag" && isPressed,
    ) ?? null
  );
}
