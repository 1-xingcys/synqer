"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createMarkVoteGuideSeenMutationOptions } from "../api/voteGuideMutation";
import type { DemoGridState } from "../logic/demoFrames";
import type { VoteGuideStep } from "../logic/guideArea";

/** Opens by itself once per person, and again whenever asked to. */
export function useVoteGuide(hasSeenVoteGuide: boolean) {
  const queryClient = useQueryClient();
  const { mutate: markSeen } = useMutation(
    createMarkVoteGuideSeenMutationOptions(queryClient),
  );
  const [step, setStep] = useState<VoteGuideStep | null>(
    hasSeenVoteGuide ? null : "select",
  );
  const [demoGrid, setDemoGrid] = useState<DemoGridState | null>(null);

  // Recorded as soon as it is shown, so leaving midway counts as well.
  useEffect(() => {
    if (!hasSeenVoteGuide) markSeen();
  }, [hasSeenVoteGuide, markSeen]);

  const openGuide = useCallback(() => setStep("select"), []);
  const showNextStep = useCallback(
    () => setStep((current) => (current === "select" ? "openTools" : "tools")),
    [],
  );
  const closeGuide = useCallback(() => setStep(null), []);

  return {
    step,
    openGuide,
    showNextStep,
    closeGuide,
    demoGrid,
    setDemoGrid,
  };
}
