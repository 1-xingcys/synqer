"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/ui/utils";

/** How much of the next column shows, as a share of a column. */
const PEEK_SHARE = 0.6;

interface PageWithPeekProps {
  columnCount: number;
  children: ReactNode;
  /** The first column of the next page. */
  peek?: ReactNode;
  onPeekClick?: () => void;
}

/** A page of dates, with the edge of the next one to show that there is more. */
export function PageWithPeek({
  columnCount,
  children,
  peek,
  onPeekClick,
}: PageWithPeekProps) {
  return (
    <div className="flex">
      {/* Opaque, as it slides over the peek of the page before it. */}
      <div
        className="min-w-0 bg-white dark:bg-zinc-900"
        style={{ flex: `${columnCount} 1 0%` }}
      >
        {children}
      </div>
      {/* A shortcut for what the pagination does, so it is not announced. */}
      {peek && (
        <button
          type="button"
          data-page-peek
          onClick={onPeekClick}
          aria-hidden
          tabIndex={-1}
          className="relative min-w-0 cursor-pointer overflow-hidden"
          style={{ flex: `${PEEK_SHARE} 1 0%` }}
        >
          <div style={{ width: `${100 / PEEK_SHARE}%` }}>{peek}</div>
        </button>
      )}
    </div>
  );
}

/** Fades the edge of the slide area. It stays put while the pages slide. */
export function PeekFade({ isShown }: { isShown: boolean }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-y-0 right-0 z-30 w-7 bg-gradient-to-r from-transparent to-white/80 transition-opacity duration-300 motion-reduce:transition-none sm:w-10 dark:to-zinc-900/80",
        !isShown && "opacity-0",
      )}
    />
  );
}
