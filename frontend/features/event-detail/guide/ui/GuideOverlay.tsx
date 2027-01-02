"use client";

import { useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DimmedBrowserBars } from "@/components/ui/DimmedBrowserBars";
import { cn } from "@/lib/ui/utils";
import { Z_INDEX } from "@/lib/ui/zIndex";
import type { GuideArea } from "../logic/guideArea";
import type { HandFrame } from "../logic/handFrames";
import { GestureDemo } from "./GestureDemo";

interface GuideOverlayProps {
  label: string;
  /** The part of the page that stays lit. */
  area: GuideArea;
  /** What the card sits next to; the lit area unless given. */
  cardArea?: GuideArea;
  cardAlign?: "center" | "end";
  cardClassName?: string;
  handFrame: HandFrame | null;
  /** From 1. */
  stepNumber: number;
  stepCount: number;
  title: string;
  children: ReactNode;
  /** While the page is still getting to the next step. */
  isAdvancing?: boolean;
  onNext: () => void;
  onClose: () => void;
  returnFocusRef: RefObject<HTMLElement | null>;
}

/** Dims the page except the part being explained, with a card beside it. */
export function GuideOverlay({
  label,
  area,
  cardArea = area,
  cardAlign = "center",
  cardClassName,
  handFrame,
  stepNumber,
  stepCount,
  title,
  children,
  isAdvancing = false,
  onNext,
  onClose,
  returnFocusRef,
}: GuideOverlayProps) {
  const t = useTranslations("joined.guide");
  const primaryButtonRef = useRef<HTMLButtonElement>(null);
  const isLastStep = stepNumber === stepCount;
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
              className="absolute rounded-lg shadow-[0_0_0_200vmax_rgb(0_0_0/0.5)] transition-[top,left,width,height] duration-300 ease-out motion-reduce:transition-none"
              style={area}
            />
            {/* Without the transition, so the card heads straight there. */}
            <PopoverPrimitive.Anchor className="absolute" style={cardArea} />
            {handFrame && <GestureDemo frame={handFrame} />}
          </div>
          <DimmedBrowserBars />
        </>,
        document.body,
      )}
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          aria-label={label}
          side="bottom"
          align={cardAlign}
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
            returnFocusRef.current?.focus({ preventScroll: true });
          }}
          className={cn(
            "w-80 max-w-[calc(100vw-1.5rem)] rounded-xl bg-white p-4 shadow-xl outline-none animate-in fade-in duration-300 motion-reduce:animate-none dark:bg-zinc-800",
            Z_INDEX.MODAL_CONTENT,
            "transition-opacity",
            cardClassName,
          )}
        >
          <div aria-live="polite" className="overflow-hidden">
            <div
              key={stepNumber}
              className="space-y-1 animate-in fade-in slide-in-from-right-3 duration-300 motion-reduce:animate-none"
            >
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                {title}
              </p>
              <div className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                {children}
              </div>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {stepNumber} / {stepCount}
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
                aria-disabled={isAdvancing}
                onClick={() => {
                  if (isLastStep) onClose();
                  else if (!isAdvancing) onNext();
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
