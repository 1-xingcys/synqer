"use client";

import { useEffect, type RefObject } from "react";
import { useTranslations } from "next-intl";
import { useGestureDemo } from "@/features/event-detail/guide/state/useGestureDemo";
import { GuideOverlay } from "@/features/event-detail/guide/ui/GuideOverlay";
import type { EventSlotUnit } from "@/types/event";
import type { ResultsAvailabilityMode } from "../../types";
import type { ResultsDemoFrame } from "../logic/resultsDemo";
import type { ResultsGuideStep } from "../state/useResultsGuide";
import {
  useResultsGuideView,
  type ResultsGuideTargets,
} from "../state/useResultsGuideView";

interface ResultsGuideProps {
  /** Null while closed. */
  step: ResultsGuideStep | null;
  slotUnit: EventSlotUnit;
  mode: ResultsAvailabilityMode;
  targets: ResultsGuideTargets;
  toolsRef: RefObject<HTMLElement | null>;
  onNext: () => void;
  onClose: () => void;
  /** The cells to show as selected, or null for the real selection. */
  onDemoCellsChange: (cells: ReadonlySet<string> | null) => void;
}

const NO_FRAMES: ResultsDemoFrame[] = [];

/** Explains how to read the cells, then how to filter the people. */
export function ResultsGuide({ step, ...props }: ResultsGuideProps) {
  return step && <OpenResultsGuide step={step} {...props} />;
}

function OpenResultsGuide({
  step,
  slotUnit,
  mode,
  targets,
  toolsRef,
  onNext,
  onClose,
  onDemoCellsChange,
}: ResultsGuideProps & { step: ResultsGuideStep }) {
  const t = useTranslations("joined.resultsGuide");
  const view = useResultsGuideView(step, targets);
  const demoFrame = useGestureDemo(view?.frames ?? NO_FRAMES);
  const demoCells =
    step === "cells" ? (demoFrame?.selectedCells ?? null) : null;
  useEffect(() => {
    onDemoCellsChange(demoCells);
    return () => onDemoCellsChange(null);
  }, [demoCells, onDemoCellsChange]);
  if (!view) return null;

  return (
    <GuideOverlay
      label={t("label")}
      area={view.area}
      handFrame={demoFrame}
      stepNumber={step === "cells" ? 1 : 2}
      stepCount={2}
      title={t(`${step}.title`, { mode })}
      onNext={onNext}
      onClose={onClose}
      returnFocusRef={toolsRef}
    >
      <p>{t(`${step}.body`, { unit: slotUnit, mode })}</p>
    </GuideOverlay>
  );
}
