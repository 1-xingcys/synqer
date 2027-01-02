"use client";

import { useCallback, useState } from "react";
import { useGuideStep } from "@/features/event-detail/guide/state/useGuideStep";
import { useAuth } from "@/hooks/useAuth";

export type ResultsGuideStep = "cells" | "filter";

/** Opens by itself only if there are votes on arrival, never midway. */
export function useResultsGuide({ hasVotes }: { hasVotes: boolean }) {
  const { user } = useAuth();
  const { step, setStep, openGuide, closeGuide } =
    useGuideStep<ResultsGuideStep>({
      guide: "results",
      firstStep: "cells",
      // Missing while an older API is still being replaced by a deploy.
      hasSeen: user?.hasSeenResultsGuide !== false,
      isReady: hasVotes,
    });
  const [demoCells, setDemoCells] = useState<ReadonlySet<string> | null>(null);

  const showNextStep = useCallback(() => setStep("filter"), [setStep]);

  return {
    step,
    openGuide,
    showNextStep,
    closeGuide,
    demoCells,
    setDemoCells,
  };
}
