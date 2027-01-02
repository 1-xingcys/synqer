"use client";

import { useCallback, useState } from "react";
import { useGuideStep } from "@/features/event-detail/guide/state/useGuideStep";
import type { DemoGridState } from "../logic/demoFrames";

/** Opening the tools menu is a step that moves on by itself. */
export type VoteGuideStep = "select" | "openTools" | "tools";

export function useVoteGuide(hasSeenVoteGuide: boolean) {
  const { step, setStep, openGuide, closeGuide } = useGuideStep<VoteGuideStep>({
    guide: "vote",
    firstStep: "select",
    hasSeen: hasSeenVoteGuide,
  });
  const [demoGrid, setDemoGrid] = useState<DemoGridState | null>(null);

  const showNextStep = useCallback(
    () => setStep((current) => (current === "select" ? "openTools" : "tools")),
    [setStep],
  );

  return {
    step,
    openGuide,
    showNextStep,
    closeGuide,
    demoGrid,
    setDemoGrid,
  };
}
