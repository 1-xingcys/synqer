"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Text } from "@/components/ui/text";
import { formatDeadlineLabel } from "@/lib/event/event-time";
import type { WallClock } from "@/lib/time";
import { VoteMode, type EventSlotUnit } from "@/types/event";
import type { ModeNotice } from "../types";
import { ModeNoticeBand } from "./ModeNoticeBand";

interface VoteInstructionProps {
  slotUnit: EventSlotUnit;
  voteMode: VoteMode;
  votingDeadline: WallClock | null;
  /** Covers the instruction while it plays. */
  modeNotice: ModeNotice | null;
  onModeNoticeEnd: () => void;
}

export function VoteInstruction({
  slotUnit,
  voteMode,
  votingDeadline,
  modeNotice,
  onModeNoticeEnd,
}: VoteInstructionProps) {
  const t = useTranslations("joined");
  const locale = useLocale();
  const deadline = votingDeadline
    ? formatDeadlineLabel(votingDeadline, locale)
    : null;
  const isAvailableMode = voteMode === VoteMode.AVAILABLE;
  const values = {
    unit: slotUnit,
    mode: (chunks: ReactNode) => (
      <strong
        className={
          isAvailableMode
            ? "font-semibold text-emerald-600 dark:text-emerald-400"
            : "font-semibold text-rose-600 dark:text-rose-400"
        }
      >
        {chunks}
      </strong>
    ),
  };
  const instruction = deadline
    ? t.rich(
        isAvailableMode
          ? "votingInstructionAvailableDeadline"
          : "votingInstructionUnavailableDeadline",
        { ...values, deadline },
      )
    : t.rich(
        isAvailableMode
          ? "votingInstructionAvailable"
          : "votingInstructionUnavailable",
        values,
      );

  return (
    <div className="relative mx-auto -mt-2 mb-2 flex min-h-9 max-w-lg items-center justify-center sm:mb-4">
      <Text variant="hint" align="center">
        {instruction}
      </Text>
      <ModeNoticeBand notice={modeNotice} onEnd={onModeNoticeEnd} />
    </div>
  );
}
