"use client";

import { Check, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { VOTE_CELL_STYLES } from "@/components/event/voteCellStyles";
import { cn } from "@/lib/ui/utils";
import { VoteMode } from "@/types/event";
import type { ModeNotice } from "../types";

/**
 * How long the grid takes to appear in a new mode or slot size. Ends with the
 * band's sweep.
 */
export const VOTE_REVEAL_MS = 1100;

interface ModeNoticeBandProps {
  notice: ModeNotice | null;
  onEnd: () => void;
}

/** Sweeps across its positioned parent, covering it for a moment. */
export function ModeNoticeBand({ notice, onEnd }: ModeNoticeBandProps) {
  const t = useTranslations("joined.modeNotice");
  const Icon = notice?.mode === VoteMode.AVAILABLE ? Check : X;

  return (
    <div role="status" className="pointer-events-none absolute inset-0">
      {notice && (
        <div
          key={notice.id}
          onAnimationEnd={onEnd}
          className={cn(
            "animate-sweep flex size-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium sm:text-sm",
            VOTE_CELL_STYLES[notice.mode].staged.fill,
            VOTE_CELL_STYLES[notice.mode].staged.mark,
          )}
        >
          <Icon aria-hidden="true" className="size-4" strokeWidth={3} />
          {t(notice.type, { mode: notice.mode })}
        </div>
      )}
    </div>
  );
}
