"use client";

import { useCallback, useRef, useState } from "react";
import type { ResultsSelection, ResultsViewProps } from "./types";
import { AddToEventTimeButton } from "./ui/AddToEventTimeButton";
import { ParticipantFilter } from "./ui/participant-filter";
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
import { ResultsGuide } from "./guide/ui/ResultsGuide";
import { useResultsGuide } from "./guide/state/useResultsGuide";
import { useRevealOnChange } from "@/features/event-detail/useRevealOnChange";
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
  tip,
  canAddToEventTime = false,
  isVotingPhase = false,
  onAddToEventTime,
  committedSlotIds,
  stagedSlotIds,
  stagedBaselineSlotIds,
}: ResultsViewProps) {
  // The one place results differ by unit: all-day events have no slot size and
  // use the calendar. Copy takes the unit as a message argument instead.
  const isAllDay = slotUnit === "DAY";
  const {
    participantFilter,
    setParticipantFilter,
    mode,
    setMode,
    granularity,
    setGranularity,
    getShareableLink,
  } = useResultsFilters({
    eventId,
    participants,
    defaultGranularity: isAllDay ? null : defaultGranularity,
  });
  const { selected: selectedParticipants, required: requiredParticipants } =
    participantFilter;
  const { copied: linkCopied, copy } = useCopyToClipboard();

  // Use hook for filtered votes calculation
  const { votesBySlot, maxVotes } = useFilteredVotes({
    votes,
    selectedParticipants,
  });
  const { getAttendance, getCount, isMissingRequired, votedCount } =
    useSlotAvailability({
      slots,
      slotUnit,
      votesBySlot,
      participants,
      selectedParticipants,
      requiredParticipants,
    });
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

  const datesRef = useRef<HTMLDivElement>(null);
  const cellsRef = useRevealOnChange(`${mode}-${granularity}`);
  const filterRef = useRef<HTMLButtonElement>(null);
  const toolsRef = useRef<HTMLButtonElement>(null);
  const guide = useResultsGuide({ hasVotes: votedCount > 0 });

  const layoutProps = {
    slots,
    mode,
    maxCount,
    getCount,
    isMissingRequired,
    getConfirmationState,
    onSelect: setSelection,
    datesRef,
    cellsRef,
    demoCells: guide.demoCells,
    toolsMenu: (
      <ResultsGridToolsMenu
        triggerRef={toolsRef}
        onOpenGuide={guide.openGuide}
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
      <ResultsGuide
        step={guide.step}
        slotUnit={slotUnit}
        mode={mode}
        targets={{ datesRef, cellsRef, filterRef }}
        toolsRef={toolsRef}
        onNext={guide.showNextStep}
        onClose={guide.closeGuide}
        onDemoCellsChange={guide.setDemoCells}
      />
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
        <div className="flex items-center justify-between gap-x-2 gap-y-3 flex-wrap mt-1">
          <HeatMapLegend maxVotes={maxCount} mode={mode} />
          <ParticipantFilter
            slotUnit={slotUnit}
            triggerRef={filterRef}
            participants={participants}
            value={participantFilter}
            onChange={setParticipantFilter}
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
            slotUnit={slotUnit}
            attendance={getAttendance(selection.slotIds)}
            requiredParticipants={requiredParticipants}
            footer={
              canAddToEventTime &&
              onAddToEventTime && (
                <AddToEventTimeButton
                  isVotingPhase={isVotingPhase}
                  onAdd={async () => {
                    if (await onAddToEventTime(selection.slotIds)) {
                      setSelection(null);
                    }
                  }}
                />
              )
            }
          />
        )}
      </div>
    </div>
  );
}
