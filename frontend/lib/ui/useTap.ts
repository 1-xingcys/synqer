"use client";

import { useRef, type MouseEvent, type PointerEvent } from "react";

/** How long after a touch its click can still arrive. */
const TOUCH_CLICK_WINDOW_MS = 700;

/**
 * Handlers for a group of buttons that get tapped in quick succession.
 *
 * iOS treats two quick taps on neighbours as a double tap and sends the second
 * click to the first button. Touch therefore acts when the finger lifts, and
 * the click that follows is ignored. Mouse and keyboard still use the click.
 */
export function useTap<T>(onTap: (value: T) => void) {
  const lastTouchRef = useRef(-Infinity);

  return (value: T) => ({
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse") return;
      lastTouchRef.current = event.timeStamp;
      // Touch stays captured by the button, so check where the finger lifted.
      const released = document.elementFromPoint(event.clientX, event.clientY);
      if (event.currentTarget.contains(released)) onTap(value);
    },
    onClick: (event: MouseEvent<HTMLElement>) => {
      const sinceTouch = event.timeStamp - lastTouchRef.current;
      // Keyboard clicks have no detail and never come from a touch.
      if (event.detail > 0 && sinceTouch < TOUCH_CLICK_WINDOW_MS) return;
      onTap(value);
    },
  });
}
