"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useMemo } from "react";
import { useHostedEventDetail } from "@/hooks/useHostedEventDetail";
import { SkeletonRegion } from "@/components/ui/skeleton-region";
import { ResultsTabSkeleton } from "../ui/ResultsTabSkeleton";
import { EventStatus } from "@/types/event";
import { normalizeGranularity, toVoteMode } from "@/lib/event/eventPreference";
import { groupVotesBySlot } from "@/lib/event/votesBySlot";
import ResultsView from "../ResultsView";
import { useAttendance } from "../state/useAttendance";
import { EventTimeSelector } from "./ui/EventTimeSelector";
import { EventResultShareButton } from "./share";
import { useEventTimeConfirmation } from "./api/useEventTimeConfirmation";
import { useEventTimeSelection } from "./state/useEventTimeSelection";
import { useParticipantsData } from "./state/useParticipantsData";

export default function HostResultsView() {
  const params = useParams();
  const eventId = params.eventId as string;
  const t = useTranslations();
  const { data, isLoading } = useHostedEventDetail(eventId);

  // Participants and votes data
  const { participantsWithAvatars, votesWithAvatars } =
    useParticipantsData(data);

  // Event time confirmation/reset logic (with optimistic updates)
  const {
    confirmError,
    addConfirmedTime,
    removeConfirmedTime,
    commitStagedConfirmation,
    discardStagedConfirmation,
    isPatchPending,
    isCommitPending,
    isDiscardPending,
  } = useEventTimeConfirmation({
    eventId,
    confirmedSlotIds: data?.event.confirmedSlotIds,
    stagedConfirmation: data?.stagedConfirmation,
  });

  const {
    displayRanges,
    committedSlotIdsSet,
    stagedSlotIdsSet,
    stagedBaselineSlotIdsSet,
    hasStagedChanges,
  } = useEventTimeSelection({
    slotUnit: data?.event.schedule.slotUnit ?? "TIME",
    slots: data?.slots ?? [],
    confirmedSlotIds: data?.event.confirmedSlotIds,
    stagedConfirmation: data?.stagedConfirmation,
  });

  // Everyone counts here: the participant filter belongs to the heatmap below.
  const votesBySlot = useMemo(
    () => groupVotesBySlot(votesWithAvatars),
    [votesWithAvatars],
  );
  const { getAttendance } = useAttendance({
    slots: data?.slots ?? [],
    slotUnit: data?.event.schedule.slotUnit ?? "TIME",
    votesBySlot,
    participants: participantsWithAvatars,
  });

  // Handle removing a confirmed time range
  const handleRemoveConfirmedTime = useCallback(
    async (rangeId: string) => {
      // Find the range by ID to get its slotIds
      const range = displayRanges.find((r) => r.id === rangeId);
      if (range) {
        await removeConfirmedTime(range.slotIds);
      }
    },
    [displayRanges, removeConfirmedTime],
  );

  const event = data?.event;
  const slots = data?.slots || [];
  const isVotingPhase = event?.status === EventStatus.VOTING;
  const hasCommittedConfirmation = committedSlotIdsSet.size > 0;
  const eventTitle = event?.title || t("event.untitled");

  // Host data comes from a separate /events/:id/hosted query, so this view shows
  // its own loading state — the same skeleton the layout just showed, so the two
  // stages read as one continuous placeholder.
  if (isLoading) {
    return (
      <SkeletonRegion>
        <ResultsTabSkeleton />
      </SkeletonRegion>
    );
  }

  if (!data || !event) {
    return null;
  }

  return (
    <div className="space-y-3 sm:space-y-6">
      {/* Error messages */}
      {confirmError && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
          <p className="text-red-600 dark:text-red-400 text-sm">
            {confirmError}
          </p>
        </div>
      )}

      {/* Event Time Selector - shows confirmed/staged times (self-hides when empty) */}
      <EventTimeSelector
        selectedRanges={displayRanges}
        getAttendance={getAttendance}
        onRemove={handleRemoveConfirmedTime}
        hasConfirmedTime={hasCommittedConfirmation}
        hasStagedChanges={hasStagedChanges}
        onCommit={() => void commitStagedConfirmation()}
        onDiscard={() => void discardStagedConfirmation()}
        isPatchPending={isPatchPending}
        isCommitPending={isCommitPending}
        isDiscardPending={isDiscardPending}
        isVotingPhase={isVotingPhase}
        headerAction={
          <EventResultShareButton
            eventId={eventId}
            eventTitle={eventTitle}
            slotUnit={event.schedule.slotUnit}
            slots={data.slots || []}
            confirmedSlotIds={event.confirmedSlotIds}
            votes={data.votes || []}
            expectedParticipants={data.expectedParticipants || []}
            hasStagedChanges={hasStagedChanges}
          />
        }
      />

      {/* Results View with HeatMap */}
      <ResultsView
        slotUnit={event.schedule.slotUnit}
        slots={slots}
        votes={votesWithAvatars}
        participants={participantsWithAvatars}
        eventId={eventId}
        defaultGranularity={normalizeGranularity(event.defaultGranularityMin)}
        defaultMode={toVoteMode(event.defaultVoteMode)}
        tip={t("hosted.eventTimeSelector.emptyHint", {
          unit: event.schedule.slotUnit,
        })}
        canAddToEventTime={true}
        isVotingPhase={isVotingPhase}
        onAddToEventTime={addConfirmedTime}
        committedSlotIds={committedSlotIdsSet}
        stagedSlotIds={stagedSlotIdsSet}
        stagedBaselineSlotIds={stagedBaselineSlotIdsSet}
      />
    </div>
  );
}
