"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import type { ResultsSelection, ResultsViewProps } from "./types";
import { ParticipantFilter } from "./ui/ParticipantFilter";
import { HeatMapLegend } from "./ui/HeatMapLegend";
import { ResultsTimeGrid } from "./ResultsTimeGrid";
import { ResultsCalendar } from "./ResultsCalendar";
import { ResultsGridToolsMenu } from "./ui/ResultsGridToolsMenu";
import { NoParticipantsSelected } from "./ui/NoParticipantsSelected";
import { SlotDetailModal } from "./ui/slot-detail-modal";
import { confirmationState } from "./logic/confirmationState";
import { useResultsFilters } from "./state/useResultsFilters";
import { useFilteredVotes } from "./state/useFilteredVotes";
import { useSlotAvailability } from "./state/useSlotAvailability";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { Z_INDEX } from "@/lib/ui/zIndex";
import { Text } from "@/components/ui/text";

export default function ResultsView({
  slotUnit,
  slots,
  votes,
  participants,
  eventId,
  defaultGranularity,
  defaultMode,
  tip,
  canAddToEventTime = false,
  isVotingPhase = false,
  onAddToEventTime,
  committedSlotIds,
  stagedSlotIds,
  stagedBaselineSlotIds,
}: ResultsViewProps) {
  const t = useTranslations("joined");
  // The one place results differ by unit: all-day events have no slot size and
  // use the calendar. Copy takes the unit as a message argument instead.
  const isAllDay = slotUnit === "DAY";
  const {
    selectedParticipants,
    setSelectedParticipants,
    mode,
    setMode,
    granularity,
    setGranularity,
    getShareableLink,
  } = useResultsFilters({
    eventId,
    participants,
    defaultMode,
    defaultGranularity: isAllDay ? null : defaultGranularity,
  });
  const { copied: linkCopied, copy } = useCopyToClipboard();

  // Use hook for filtered votes calculation
  const { votesBySlot, maxVotes } = useFilteredVotes({
    votes,
    selectedParticipants,
  });
  const {
    getAvailableVotes,
    getUnavailableParticipants,
    getCount,
    notVotedParticipants,
    votedCount,
  } = useSlotAvailability({ votesBySlot, participants, selectedParticipants });
  const maxCount = mode === "available" ? maxVotes : votedCount;

  const getConfirmationState = useCallback(
    (slotIds: string[]) =>
      confirmationState(slotIds, {
        committed: committedSlotIds,
        staged: stagedSlotIds,
        baseline: stagedBaselineSlotIds,
      }),
    [committedSlotIds, stagedSlotIds, stagedBaselineSlotIds],
  );

  const [selection, setSelection] = useState<ResultsSelection | null>(null);

  const layoutProps = {
    slots,
    mode,
    maxCount,
    getCount,
    getConfirmationState,
    onSelect: setSelection,
    toolsMenu: (
      <ResultsGridToolsMenu
        mode={mode}
        onModeChange={setMode}
        granularity={
          granularity === null
            ? undefined
            : { value: granularity, onChange: setGranularity }
        }
        getShareableLink={getShareableLink}
        onCopyShareLink={() => {
          void copy(getShareableLink());
        }}
        linkCopied={linkCopied}
      />
    ),
  };

  // Show empty state if no participants selected
  const showEmptyState = selectedParticipants.size === 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Tip */}
      {tip && (
        <Text variant="hint" align="center">
          {tip}
        </Text>
      )}
      <div
        className={`relative flex flex-col ${Z_INDEX.GRID_BASE} bg-white dark:bg-zinc-900 rounded-lg border border-gray-200 dark:border-zinc-800 p-3 sm:p-5 mt-3 sm:mt-4`}
      >
        {/* Filter & Legend Section */}
        <div className="flex items-center justify-between gap-3 flex-wrap mt-1">
          <HeatMapLegend maxVotes={maxCount} mode={mode} />
          <ParticipantFilter
            participants={participants}
            selectedParticipants={selectedParticipants}
            onSelectionChange={setSelectedParticipants}
          />
        </div>

        <div className="mt-3 border-t border-zinc-200 dark:border-zinc-700" />

        {/* Heatmap Grid */}
        {showEmptyState ? (
          <NoParticipantsSelected />
        ) : granularity === null ? (
          <ResultsCalendar {...layoutProps} />
        ) : (
          <ResultsTimeGrid {...layoutProps} granularity={granularity} />
        )}

        {selection && (
          <SlotDetailModal
            isOpen
            onClose={() => setSelection(null)}
            selection={selection}
            voters={getAvailableVotes(selection.slotIds)}
            nonVoters={getUnavailableParticipants(selection.slotIds)}
            notVoted={notVotedParticipants}
            totalFiltered={selectedParticipants.size}
            mode={mode}
            rangeHint={t("results.rangeHint", { unit: slotUnit })}
            canAddToEventTime={canAddToEventTime}
            isVotingPhase={isVotingPhase}
            onAddToEventTime={onAddToEventTime}
          />
        )}
      </div>
    </div>
  );
}
