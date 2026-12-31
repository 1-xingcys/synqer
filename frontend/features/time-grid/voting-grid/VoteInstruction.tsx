"use client";

import { useLocale, useTranslations } from "next-intl";
import { Text } from "@/components/ui/text";
import { formatDeadlineLabel } from "@/lib/event/event-time";
import type { WallClock } from "@/lib/time";
import { VoteMode, type EventSlotUnit } from "@/types/event";

interface VoteInstructionProps {
  slotUnit: EventSlotUnit;
  voteMode: VoteMode;
  votingDeadline: WallClock | null;
}

export function VoteInstruction({
  slotUnit,
  voteMode,
  votingDeadline,
}: VoteInstructionProps) {
  const t = useTranslations("joined");
  const locale = useLocale();
  const deadline = votingDeadline
    ? formatDeadlineLabel(votingDeadline, locale)
    : null;
  const instruction =
    voteMode === VoteMode.AVAILABLE
      ? deadline
        ? t("votingInstructionAvailableDeadline", { deadline, unit: slotUnit })
        : t("votingInstructionAvailable", { unit: slotUnit })
      : deadline
        ? t("votingInstructionUnavailableDeadline", {
            deadline,
            unit: slotUnit,
          })
        : t("votingInstructionUnavailable", { unit: slotUnit });

  return (
    <Text variant="hint" align="center">
      {instruction}
    </Text>
  );
}
