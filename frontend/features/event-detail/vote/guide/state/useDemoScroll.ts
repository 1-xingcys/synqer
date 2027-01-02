"use client";

import { useEffect, type RefObject } from "react";
import type { DemoFrame } from "../logic/demoFrames";

/**
 * Slides the cells behind the header as if the page scrolled. Scrolling it for
 * real is unreliable on iOS while the guide locks the page.
 */
export function useDemoScroll(
  cellsRef: RefObject<HTMLElement | null>,
  frame: DemoFrame | null,
) {
  const scrolledBy = frame?.scrolledBy ?? 0;
  const moveMs = frame?.moveMs ?? 0;

  useEffect(() => {
    const cells = cellsRef.current;
    if (!cells) return;
    cells.style.transition = `transform ${moveMs}ms linear`;
    cells.style.transform =
      scrolledBy > 0 ? `translateY(${-scrolledBy}px)` : "";
  }, [cellsRef, scrolledBy, moveMs]);

  useEffect(() => {
    const cells = cellsRef.current;
    return () => {
      if (cells) clearDemoScroll(cells);
    };
  }, [cellsRef]);
}

export function clearDemoScroll(cells: HTMLElement) {
  cells.style.transition = "";
  cells.style.transform = "";
}
