"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/ui/utils";
import { Z_INDEX } from "@/lib/ui/zIndex";

interface ToolsMenuPanelProps {
  isOpen: boolean;
  children: ReactNode;
}

/** The menu under a tools button, which grows out of the button and back. */
export function ToolsMenuPanel({ isOpen, children }: ToolsMenuPanelProps) {
  // Outlives isOpen until the closing animation ends.
  const [isRendered, setIsRendered] = useState(isOpen);
  if (isOpen && !isRendered) setIsRendered(true);
  if (!isRendered) return null;

  return (
    <div
      inert={!isOpen}
      onAnimationEnd={() => {
        if (!isOpen) setIsRendered(false);
      }}
      className={cn(
        // No duration rather than no animation, so that it still ends.
        "absolute right-0 top-full mt-1 w-64 origin-top-right motion-reduce:duration-0 bg-white dark:bg-zinc-800 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 py-1",
        Z_INDEX.GRID_BASE,
        isOpen
          ? "animate-in fade-in zoom-in-50 duration-300 ease-out"
          : "animate-out fade-out zoom-out-50 fill-mode-forwards duration-150 ease-in",
      )}
    >
      {children}
    </div>
  );
}
