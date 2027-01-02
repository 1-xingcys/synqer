"use client";

import { useEffect, useState, type RefObject } from "react";
import {
  buildLeaveToolsFrames,
  buildOpenToolsFrames,
  buildSelectFrames,
  type DemoFrame,
} from "../logic/demoFrames";
import {
  datesAndCellsBox,
  isSameArea,
  toGuideArea,
  type GuideArea,
  type VoteGuideStep,
} from "../logic/guideArea";
import { needsScrollHint, readDemoSpots } from "./readDemoSpots";
import { clearDemoScroll } from "./useDemoScroll";
import { useRestoreScroll } from "./useRestoreScroll";

/** The elements the guide points at. */
export interface VoteGuideTargets {
  datesRef: RefObject<HTMLElement | null>;
  cellsRef: RefObject<HTMLElement | null>;
  toolsRef: RefObject<HTMLElement | null>;
  /** The vote modes inside the open tools menu. */
  modesRef: RefObject<HTMLElement | null>;
}

interface GuideView {
  area: GuideArea;
  /** What the card sits next to. */
  cardArea: GuideArea;
  frames: DemoFrame[];
  /** Whether to explain how to scroll. */
  hasScrollHint: boolean;
}

/** Room for the card under the lit area. */
const CARD_ROOM = 240;

const boxOf = (element: Element) => element.getBoundingClientRect();
/** Instant, since the open guide locks the page and would stop a smooth one. */
const jumpTo = (top: number) => window.scrollTo({ top, behavior: "instant" });

/** Brings the lit area and its card into view. */
function revealSelectStep(dates: HTMLElement, cells: HTMLElement) {
  const lit = datesAndCellsBox(boxOf(dates), boxOf(cells));
  const hidden = lit.bottom + CARD_ROOM - window.innerHeight;
  if (hidden > 0) jumpTo(window.scrollY + Math.min(hidden, lit.top));
}

/** What to light up and act out, followed while the layout settles. */
export function useGuideView(
  step: VoteGuideStep,
  { datesRef, cellsRef, toolsRef, modesRef }: VoteGuideTargets,
): GuideView | null {
  const [view, setView] = useState<GuideView | null>(null);
  useRestoreScroll(cellsRef);

  useEffect(() => {
    const dates = datesRef.current;
    const cells = cellsRef.current;
    if (!dates || !cells) return;
    if (step === "select") revealSelectStep(dates, cells);
    const hasScrollHint = step === "select" && needsScrollHint(cells);

    const measureArea = () => {
      if (step === "select") {
        return toGuideArea(datesAndCellsBox(boxOf(dates), boxOf(cells)));
      }
      if (step === "openTools") {
        return toolsRef.current && toGuideArea(boxOf(toolsRef.current));
      }
      return modesRef.current && toGuideArea(boxOf(modesRef.current), 0);
    };
    const buildFrames = (area: GuideArea) => {
      if (step !== "select") {
        if (!toolsRef.current) return [];
        const button = boxOf(toolsRef.current);
        return step === "openTools"
          ? buildOpenToolsFrames(button)
          : buildLeaveToolsFrames(button);
      }
      // The demo itself may have moved the cells.
      clearDemoScroll(cells);
      return buildSelectFrames(
        readDemoSpots(area, dates, cells, hasScrollHint),
      );
    };

    let frame = 0;
    let shown: GuideArea | null = null;
    const follow = () => {
      const area = measureArea();
      if (area && !isSameArea(shown, area)) {
        shown = area;
        const frames = buildFrames(area);
        setView((previous) => ({
          area,
          // The card fades out where it is while the menu opens.
          cardArea: step === "openTools" && previous ? previous.cardArea : area,
          frames,
          hasScrollHint:
            step === "openTools" && previous
              ? previous.hasScrollHint
              : hasScrollHint,
        }));
      }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [step, datesRef, cellsRef, toolsRef, modesRef]);

  return view;
}
