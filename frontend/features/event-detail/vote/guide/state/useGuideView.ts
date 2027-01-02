"use client";

import { useEffect, useState, type RefObject } from "react";
import {
  boxOf,
  datesAndCellsBox,
  toGuideArea,
  type GuideArea,
} from "@/features/event-detail/guide/logic/guideArea";
import {
  followArea,
  revealBox,
} from "@/features/event-detail/guide/state/guideAreaOnScreen";
import { useRestoreScroll } from "@/features/event-detail/guide/state/useRestoreScroll";
import {
  buildLeaveToolsFrames,
  buildOpenToolsFrames,
  buildSelectFrames,
  type DemoFrame,
} from "../logic/demoFrames";
import { needsScrollHint, readDemoSpots } from "./readDemoSpots";
import { clearDemoScroll } from "./useDemoScroll";
import type { VoteGuideStep } from "./useVoteGuide";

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
    if (step === "select") {
      revealBox(datesAndCellsBox(boxOf(dates), boxOf(cells)));
    }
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

    return followArea(measureArea, (area) => {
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
    });
  }, [step, datesRef, cellsRef, toolsRef, modesRef]);

  return view;
}
