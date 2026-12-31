"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/ui/utils";
import { Z_INDEX } from "@/lib/ui/zIndex";

interface DialogProps {
  isOpen: boolean;
  /** Called on Escape and on a tap outside the card. */
  onClose: () => void;
  /** Extra classes for the card. */
  className?: string;
  /** Only mounted while the dialog is open. */
  children: ReactNode;
}

/** A card in the middle of the screen, for questions and explanations. */
export function Dialog({ isOpen, onClose, className, children }: DialogProps) {
  useDialogBehavior(isOpen, onClose);
  if (!isOpen) return null;

  return createPortal(
    <div className={`fixed inset-0 ${Z_INDEX.MODAL_BACKDROP}`}>
      <div
        className="absolute inset-0 touch-none bg-black/50"
        onClick={onClose}
      />
      <div className="pointer-events-none relative flex min-h-full items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          className={cn(
            "pointer-events-auto w-full max-w-md rounded-lg border border-border bg-background p-6 shadow-lg",
            className,
          )}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

interface BottomSheetProps extends DialogProps {
  size?: "md" | "2xl";
}

/** A card that slides up on mobile and sits in the middle on desktop. */
export function BottomSheet({
  isOpen,
  onClose,
  size = "md",
  className,
  children,
}: BottomSheetProps) {
  useDialogBehavior(isOpen, onClose);
  if (!isOpen) return null;

  return createPortal(
    <>
      <div
        className={`fixed inset-0 touch-none ${Z_INDEX.MODAL_BACKDROP} bg-black/55 backdrop-blur-sm animate-in fade-in duration-200`}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          `fixed ${Z_INDEX.MODAL_CONTENT} inset-x-4 bottom-4 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-300`,
          size === "md"
            ? "sm:w-full sm:max-w-md"
            : "sm:w-[calc(100%-3rem)] sm:max-w-2xl",
        )}
      >
        <div
          className={cn(
            "overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900",
            className,
          )}
        >
          {children}
        </div>
      </div>
    </>,
    document.body,
  );
}

function useDialogBehavior(isOpen: boolean, onClose: () => void) {
  useEffect(() => {
    if (!isOpen) return;

    const { overflow, paddingRight } = document.body.style;
    // Hiding the scrollbar widens the page, which would shift it sideways.
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);
}
