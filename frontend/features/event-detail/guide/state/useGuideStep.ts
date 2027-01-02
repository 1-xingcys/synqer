"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createMarkGuideSeenMutationOptions,
  type GuideName,
} from "../api/guideSeenMutation";

interface UseGuideStepProps<Step> {
  guide: GuideName;
  firstStep: Step;
  hasSeen: boolean;
  /** Whether there is something to explain; only matters on arrival. */
  isReady?: boolean;
}

/** Opens by itself once per person, and again whenever asked to. */
export function useGuideStep<Step extends string>({
  guide,
  firstStep,
  hasSeen,
  isReady = true,
}: UseGuideStepProps<Step>) {
  const queryClient = useQueryClient();
  const { mutate: markSeen } = useMutation(
    createMarkGuideSeenMutationOptions(queryClient, guide),
  );
  const [step, setStep] = useState<Step | null>(
    hasSeen || !isReady ? null : firstStep,
  );
  const isOpen = step !== null;

  // Recorded as soon as it is shown, so leaving midway counts as well.
  useEffect(() => {
    if (isOpen && !hasSeen) markSeen();
  }, [isOpen, hasSeen, markSeen]);

  const openGuide = useCallback(() => setStep(firstStep), [firstStep]);
  const closeGuide = useCallback(() => setStep(null), []);

  return { step, setStep, openGuide, closeGuide };
}
