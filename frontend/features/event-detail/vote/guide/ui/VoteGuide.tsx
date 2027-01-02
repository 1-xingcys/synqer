"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { useGestureDemo } from "@/features/event-detail/guide/state/useGestureDemo";
import { GuideOverlay } from "@/features/event-detail/guide/ui/GuideOverlay";
import { cn } from "@/lib/ui/utils";
import { VoteMode, type EventSlotUnit } from "@/types/event";
import type {
  DemoFrame,
  DemoGesture,
  DemoGridState,
} from "../logic/demoFrames";
import { useDemoScroll } from "../state/useDemoScroll";
import { useGuideView, type VoteGuideTargets } from "../state/useGuideView";
import type { VoteGuideStep } from "../state/useVoteGuide";

interface VoteGuideProps {
  /** Null while closed. */
  step: VoteGuideStep | null;
  slotUnit: EventSlotUnit;
  voteMode: VoteMode;
  targets: VoteGuideTargets;
  onNext: () => void;
  onClose: () => void;
  /** What the grid should show for the demo, or null for the real vote. */
  onDemoGridChange: (grid: DemoGridState | null) => void;
}

const NO_FRAMES: DemoFrame[] = [];

/** Explains how to select, then where to find the other vote mode. */
export function VoteGuide({ step, ...props }: VoteGuideProps) {
  return step && <OpenVoteGuide step={step} {...props} />;
}

function OpenVoteGuide({
  step,
  slotUnit,
  voteMode,
  targets,
  onNext,
  onClose,
  onDemoGridChange,
}: VoteGuideProps & { step: VoteGuideStep }) {
  const t = useTranslations("joined.voteGuide");
  const view = useGuideView(step, targets);
  const isOpeningTools = step === "openTools";
  const demoFrame = useGestureDemo(
    view?.frames ?? NO_FRAMES,
    isOpeningTools ? onNext : undefined,
  );
  const demoGrid = step === "select" ? (demoFrame?.grid ?? null) : null;
  useEffect(() => {
    onDemoGridChange(demoGrid);
    return () => onDemoGridChange(null);
  }, [demoGrid, onDemoGridChange]);
  useDemoScroll(targets.cellsRef, demoFrame);
  if (!view) return null;

  const isLastStep = step === "tools";
  const cardStep = isLastStep ? "tools" : "select";
  const highlightDuring = (gesture: DemoGesture) =>
    cn(
      "transition-colors duration-300",
      demoFrame?.gesture === gesture && "text-sky-700 dark:text-sky-300",
    );
  const otherMode =
    voteMode === VoteMode.AVAILABLE ? VoteMode.UNAVAILABLE : VoteMode.AVAILABLE;

  return (
    <GuideOverlay
      label={t("label")}
      area={view.area}
      cardArea={view.cardArea}
      cardAlign={isLastStep ? "end" : "center"}
      // Out of the way while the menu opens, then back beside it.
      cardClassName={cn(
        isOpeningTools && "pointer-events-none opacity-0",
        isLastStep && "delay-300",
      )}
      handFrame={demoFrame}
      stepNumber={isLastStep ? 2 : 1}
      stepCount={2}
      title={t(`${cardStep}.title`, { unit: slotUnit, otherMode })}
      isAdvancing={isOpeningTools}
      onNext={onNext}
      onClose={onClose}
      returnFocusRef={targets.toolsRef}
    >
      <p className={highlightDuring("tapDate")}>
        {t(`${cardStep}.body`, { unit: slotUnit, otherMode })}
      </p>
      {cardStep === "select" && view.hasScrollHint && (
        <p className={highlightDuring("swipe")}>{t("select.scrollHint")}</p>
      )}
    </GuideOverlay>
  );
}
