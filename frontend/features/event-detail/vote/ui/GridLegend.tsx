"use client";

import { useTranslations } from "next-intl";
import {
  VOTE_CELL_STYLES,
  type VoteCellState,
} from "@/components/event/voteCellStyles";
import { cn } from "@/lib/ui/utils";
import { VoteMode } from "@/types/event";
import type { VoteChange } from "../logic/voteChange";
import { VoteChangeMark } from "./VoteChangeMark";

interface LegendItem {
  state: VoteCellState;
  change: VoteChange;
  label: string;
}

interface GridLegendProps {
  voteMode: VoteMode;
  hasStagedVoteDraft: boolean;
  hasCommittedVote: boolean;
  /** Explain the Google Calendar overlay. */
  showGoogleCalendar?: boolean;
}

export function GridLegend({
  voteMode,
  hasStagedVoteDraft,
  hasCommittedVote,
  showGoogleCalendar = false,
}: GridLegendProps) {
  const t = useTranslations("joined");
  const isAvailableMode = voteMode === VoteMode.AVAILABLE;

  const items: LegendItem[] = [
    {
      state: "committed",
      change: "none",
      label: t(
        isAvailableMode
          ? "legendCommittedAvailable"
          : "legendCommittedUnavailable",
      ),
    },
  ];
  if (hasStagedVoteDraft) {
    items.push({
      state: "staged",
      change: "added",
      label: t(
        isAvailableMode ? "legendStagedAvailable" : "legendStagedUnavailable",
      ),
    });
  }
  // Only a submitted answer can be taken back.
  if (hasStagedVoteDraft && hasCommittedVote) {
    items.push({
      state: "removed",
      change: "removed",
      label: t(
        isAvailableMode ? "legendRemovedAvailable" : "legendRemovedUnavailable",
      ),
    });
  }
  items.push({
    state: "none",
    change: "none",
    label: t(isAvailableMode ? "legendUnavailable" : "legendAvailable"),
  });

  return (
    <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-gray-500 dark:text-zinc-400">
      {items.map(({ state, change, label }) => (
        <div key={state} className="flex items-center gap-2">
          <div
            className={cn(
              "relative size-4 rounded",
              VOTE_CELL_STYLES[voteMode][state].fill,
              state === "none" && "border border-gray-200 dark:border-zinc-700",
            )}
          >
            <VoteChangeMark change={change} state={state} voteMode={voteMode} />
          </div>
          <span>{label}</span>
        </div>
      ))}
      {/* Calendar event legend */}
      {showGoogleCalendar && (
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-orange-400/80 dark:bg-orange-500/70" />
          <span>{t("googleCalendar.legendCalendarEvent")}</span>
        </div>
      )}
    </div>
  );
}
