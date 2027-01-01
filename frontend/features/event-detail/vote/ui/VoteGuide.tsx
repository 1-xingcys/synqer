"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DimmedBrowserBars } from "@/components/ui/DimmedBrowserBars";
import { cn } from "@/lib/ui/utils";
import { Z_INDEX } from "@/lib/ui/zIndex";
import { VoteMode, type EventSlotUnit } from "@/types/event";
import type {
  DemoFrame,
  DemoGesture,
  DemoGridState,
} from "../logic/demoFrames";
import type { VoteGuideStep } from "../logic/guideArea";
import { useDemoScroll } from "../state/useDemoScroll";
import { useGestureDemo } from "../state/useGestureDemo";
import { useGuideView, type VoteGuideTargets } from "../state/useGuideView";
import { GestureDemo } from "./GestureDemo";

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

/** Dims the page except the part being explained, with a card beside it. */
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
  const primaryButtonRef = useRef<HTMLButtonElement>(null);
  if (!view) return null;

  const { area, cardArea, hasScrollHint } = view;
  const isLastStep = step === "tools";
  const cardStep = isLastStep ? "tools" : "select";
  const highlightDuring = (gesture: DemoGesture) =>
    cn(
      "transition-colors duration-300",
      demoFrame?.gesture === gesture && "text-sky-700 dark:text-sky-300",
    );
  const otherMode =
    voteMode === VoteMode.AVAILABLE ? VoteMode.UNAVAILABLE : VoteMode.AVAILABLE;
  const keepOpen = (event: Event) => event.preventDefault();

  return (
    <PopoverPrimitive.Root open modal>
      {createPortal(
        <>
          <div
            aria-hidden="true"
            className={cn(
              "fixed inset-0 touch-none overflow-hidden animate-in fade-in duration-300 motion-reduce:animate-none",
              Z_INDEX.MODAL_BACKDROP,
            )}
          >
            {/* The shadow is the dimming, so the area itself stays lit. */}
            <div
              className="absolute rounded-lg shadow-[0_0_0_200vmax_rgb(0_0_0/0.5)] transition-[top,left,width,height] duration-500 ease-out motion-reduce:transition-none"
              style={area}
            />
            {/* Without the transition, so the card heads straight there. */}
            <PopoverPrimitive.Anchor className="absolute" style={cardArea} />
            {demoFrame && <GestureDemo frame={demoFrame} />}
          </div>
          <DimmedBrowserBars />
        </>,
        document.body,
      )}
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          aria-label={t("label")}
          side="bottom"
          align={isLastStep ? "end" : "center"}
          sideOffset={4}
          collisionPadding={12}
          updatePositionStrategy="always"
          onInteractOutside={keepOpen}
          onEscapeKeyDown={onClose}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            primaryButtonRef.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            targets.toolsRef.current?.focus({ preventScroll: true });
          }}
          className={cn(
            "w-80 max-w-[calc(100vw-1.5rem)] rounded-xl bg-white p-4 shadow-xl outline-none animate-in fade-in duration-300 motion-reduce:animate-none dark:bg-zinc-800",
            Z_INDEX.MODAL_CONTENT,
            // Out of the way while the menu opens, then back beside it.
            "transition-opacity",
            isOpeningTools && "pointer-events-none opacity-0",
            isLastStep && "delay-300",
          )}
        >
          <div aria-live="polite" className="overflow-hidden">
            <div
              key={cardStep}
              className="space-y-1 animate-in fade-in slide-in-from-right-3 duration-500 motion-reduce:animate-none"
            >
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                {t(`${cardStep}.title`, { unit: slotUnit, otherMode })}
              </p>
              <div className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                <p className={highlightDuring("tapDate")}>
                  {t(`${cardStep}.body`, { unit: slotUnit, otherMode })}
                </p>
                {cardStep === "select" && hasScrollHint && (
                  <p className={highlightDuring("swipe")}>
                    {t("select.scrollHint")}
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {isLastStep ? 2 : 1} / 2
            </span>
            <div className="flex items-center gap-1">
              {!isLastStep && (
                <Button variant="ghost" size="sm" onClick={onClose}>
                  {t("skip")}
                </Button>
              )}
              <Button
                ref={primaryButtonRef}
                size="sm"
                // Not disabled, which would drop the keyboard focus.
                aria-disabled={isOpeningTools}
                onClick={() => {
                  if (isLastStep) onClose();
                  else if (!isOpeningTools) onNext();
                }}
              >
                {t(isLastStep ? "done" : "next")}
              </Button>
            </div>
          </div>
          <PopoverPrimitive.Arrow
            width={16}
            height={8}
            className="fill-white dark:fill-zinc-800"
          />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
