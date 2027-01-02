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
  buildCellsFrames,
  buildFilterFrames,
  type ResultsDemoFrame,
} from "../logic/resultsDemo";
import { readDemoCells } from "./readDemoCells";
import type { ResultsGuideStep } from "./useResultsGuide";

/** The elements the guide points at. */
export interface ResultsGuideTargets {
  datesRef: RefObject<HTMLElement | null>;
  cellsRef: RefObject<HTMLElement | null>;
  filterRef: RefObject<HTMLElement | null>;
}

interface ResultsGuideView {
  area: GuideArea;
  frames: ResultsDemoFrame[];
}

/** What to light up and act out, followed while the layout settles. */
export function useResultsGuideView(
  step: ResultsGuideStep,
  { datesRef, cellsRef, filterRef }: ResultsGuideTargets,
): ResultsGuideView | null {
  const [view, setView] = useState<ResultsGuideView | null>(null);
  useRestoreScroll(cellsRef);

  useEffect(() => {
    const dates = datesRef.current;
    const cells = cellsRef.current;
    const filter = filterRef.current;
    if (!dates || !cells || !filter) return;

    const measure = () =>
      step === "cells"
        ? datesAndCellsBox(boxOf(dates), boxOf(cells))
        : boxOf(filter);
    revealBox(measure());
    return followArea(
      () => toGuideArea(measure()),
      (area) => {
        const inView = {
          top: boxOf(dates).bottom,
          bottom: area.top + area.height,
        };
        setView({
          area,
          frames:
            step === "cells"
              ? buildCellsFrames(readDemoCells(cells, inView))
              : buildFilterFrames(boxOf(filter)),
        });
      },
    );
  }, [step, datesRef, cellsRef, filterRef]);

  return view;
}
