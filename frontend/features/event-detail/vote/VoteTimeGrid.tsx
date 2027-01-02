"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { VoteTimeGridProps } from "./types";
import { usePageSlide, useStickyActive } from "@/components/time-grid/hooks";
import { useRevealOnChange } from "@/features/event-detail/useRevealOnChange";
import { VOTE_REVEAL_MS } from "./ui/ModeNoticeBand";
import { useVoteGuide } from "./guide/state/useVoteGuide";
import { useVoteTimeGrid } from "./state/useVoteTimeGrid";
import { formatMinutesToTime } from "@/lib/time/minuteOfDay";
import { BottomSheet } from "@/components/ui/Dialog";
import { Z_INDEX } from "@/lib/ui/zIndex";
import {
  DateHeader,
  TimeColumn,
  DatePagination,
} from "@/components/time-grid/ui";
import { GridLegend } from "./ui/GridLegend";
import { SlotMatrix } from "./time-grid/ui/SlotMatrix";
import { GoogleCalendarPanel } from "./google-calendar/GoogleCalendarPanel";
import { GridToolsMenu } from "./ui/GridToolsMenu";
import { VoteStatusBar } from "./ui/VoteStatusBar";
import { VoteGuide } from "./guide/ui/VoteGuide";
import { VoteInstruction } from "./ui/VoteInstruction";

export default function VoteTimeGrid({
  votingDeadline,
  ...props
}: VoteTimeGridProps) {
  const { eventId, currentUserHasVoted, hasSeenVoteGuide } = props;
  const tJoined = useTranslations("joined");
  const [isGoogleCalendarOpen, setIsGoogleCalendarOpen] = useState(false);
  const { sentinelRef, isStickyActive } = useStickyActive();
  const guide = useVoteGuide(hasSeenVoteGuide);
  const { selection, pagination, matrix, googleCalendar } = useVoteTimeGrid({
    ...props,
    demoGrid: guide.demoGrid,
  });

  const {
    voteMode,
    setVoteMode,
    clearSelection,
    selectAll,
    markAllAvailable,
    isMarkingAllAvailable,
    hasStagedVoteDraft,
    commitStagedVotes,
    isCommitting,
    commitFeedback,
    hasSaveFailed,
    modeNotice,
    clearModeNotice,
    isDayFullySelected,
    selectEntireDay,
  } = selection;

  const {
    columns,
    paginatedDates,
    currentPage,
    datesPerPage,
    setCurrentPage,
    unseenPage,
    peekColumn,
  } = pagination;

  const {
    granularity,
    setGranularity,
    slotHeight,
    mergedTimeRows,
    slotMatrixRows,
    peekCells,
    isDragging,
    handleGridMouseUp,
    handleMergedMouseDown,
    handleMergedMouseEnter,
    handleMergedTouchStart,
    handleMergedTouchMove,
    handleMergedTouchEnd,
    handleMergedClick,
  } = matrix;

  const {
    googleCalendarStatus,
    googleCalendarLoading,
    googleCalendarEvents,
    conflictingSlotIds,
    loadingGoogleCalendarEvents,
    showGoogleCalendar,
    setShowGoogleCalendar,
    isGoogleCalendarSupported,
    connectGoogleCalendar,
    disconnectGoogleCalendar,
    markConflictsAsUnavailable,
  } = googleCalendar;
  const { datesSlideRef, cellsSlideRef, slideToPage } = usePageSlide({
    currentPage,
    setCurrentPage,
  });
  const showNextPage = useCallback(
    () => slideToPage(currentPage + 1),
    [slideToPage, currentPage],
  );
  const gridRef = useRevealOnChange(
    `${voteMode}-${granularity}`,
    VOTE_REVEAL_MS,
  );
  const datesRef = useRef<HTMLDivElement>(null);
  const toolsRef = useRef<HTMLButtonElement>(null);
  const modesRef = useRef<HTMLDivElement>(null);
  const guideTargets = { datesRef, cellsRef: gridRef, toolsRef, modesRef };
  const firstTimeLabel =
    mergedTimeRows.length > 0
      ? formatMinutesToTime(mergedTimeRows[0].startMinute)
      : undefined;

  return (
    <div className="space-y-4 sm:space-y-6">
      <VoteGuide
        step={guide.step}
        slotUnit="TIME"
        voteMode={voteMode}
        targets={guideTargets}
        onNext={guide.showNextStep}
        onClose={guide.closeGuide}
        onDemoGridChange={guide.setDemoGrid}
      />
      <VoteInstruction
        slotUnit="TIME"
        voteMode={voteMode}
        votingDeadline={votingDeadline}
        modeNotice={modeNotice}
        onModeNoticeEnd={clearModeNotice}
      />
      <div
        className={`relative ${Z_INDEX.GRID_BASE} bg-white dark:bg-zinc-900 shadow rounded-lg overflow-visible border border-gray-200 dark:border-zinc-800 px-2 pb-2 sm:px-6 sm:pb-6`}
      >
        <div>
          <div ref={sentinelRef} className="h-px" aria-hidden />

          <div
            className={`sticky top-0 ${Z_INDEX.GRID_BASE} bg-white dark:bg-zinc-900 backdrop-blur supports-[backdrop-filter]:bg-white/100 dark:supports-[backdrop-filter]:bg-zinc-900/100 space-y-2 sm:space-y-4`}
          >
            <VoteStatusBar
              hasStagedVoteDraft={hasStagedVoteDraft}
              hasCommittedVote={currentUserHasVoted}
              isCommitting={isCommitting}
              commitFeedback={commitFeedback}
              hasSaveFailed={hasSaveFailed}
              onCommit={commitStagedVotes}
              voteMode={voteMode}
              slotUnit="TIME"
              onMarkAllAvailable={markAllAvailable}
              isMarkingAllAvailable={isMarkingAllAvailable}
              unseenPagePrompt={
                unseenPage === null
                  ? null
                  : {
                      isNext: unseenPage === currentPage + 1,
                      onShow: () => slideToPage(unseenPage),
                    }
              }
            />
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <DatePagination
                  columns={columns}
                  currentPage={currentPage}
                  datesPerPage={datesPerPage}
                  onPageChange={slideToPage}
                />
              </div>
              <GridToolsMenu
                triggerRef={toolsRef}
                modesRef={modesRef}
                isShownByGuide={guide.step === "tools"}
                onOpenGuide={guide.openGuide}
                slotUnit="TIME"
                voteMode={voteMode}
                onModeChange={setVoteMode}
                granularity={{ value: granularity, onChange: setGranularity }}
                onSelectAll={selectAll}
                onClearSelection={clearSelection}
                googleCalendar={
                  isGoogleCalendarSupported
                    ? {
                        status: googleCalendarStatus,
                        onOpenPanel: () => setIsGoogleCalendarOpen(true),
                        onDisconnect: disconnectGoogleCalendar,
                      }
                    : undefined
                }
              />
            </div>

            <div ref={datesRef}>
              <DateHeader
                slideAreaRef={datesSlideRef}
                peekColumn={peekColumn}
                onPeekClick={showNextPage}
                columns={columns.filter((column) =>
                  paginatedDates.includes(column.key),
                )}
                isDayFullySelected={isDayFullySelected}
                onSelectDay={selectEntireDay}
                firstTimeLabel={firstTimeLabel}
                isStickyActive={
                  isStickyActive || Boolean(guide.demoGrid?.isScrolled)
                }
              />
            </div>
          </div>

          <div
            ref={gridRef}
            className="select-none touch-pan-y"
            onMouseUp={handleGridMouseUp}
          >
            <div className="relative">
              <div className="flex">
                <TimeColumn
                  mergedTimeRows={mergedTimeRows}
                  slotHeight={slotHeight}
                  showFirstBoundaryLabel={false}
                />

                <SlotMatrix
                  slideAreaRef={cellsSlideRef}
                  peekCells={peekCells}
                  onPeekClick={showNextPage}
                  rows={slotMatrixRows}
                  voteMode={voteMode}
                  isDragging={isDragging}
                  slotHeight={slotHeight}
                  showGoogleCalendar={showGoogleCalendar}
                  onMouseDown={handleMergedMouseDown}
                  onMouseEnter={handleMergedMouseEnter}
                  onTouchStart={handleMergedTouchStart}
                  onTouchMove={handleMergedTouchMove}
                  onTouchEnd={handleMergedTouchEnd}
                  onClick={handleMergedClick}
                />
              </div>
            </div>
          </div>

          <div className="mt-2 sm:mt-4">
            <GridLegend
              voteMode={voteMode}
              hasStagedVoteDraft={hasStagedVoteDraft}
              hasCommittedVote={currentUserHasVoted}
              showGoogleCalendar={
                showGoogleCalendar && googleCalendarEvents.length > 0
              }
            />
          </div>
        </div>

        <BottomSheet
          isOpen={isGoogleCalendarSupported && isGoogleCalendarOpen}
          onClose={() => setIsGoogleCalendarOpen(false)}
          size="2xl"
        >
          <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50/80 dark:bg-zinc-800/60">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {tJoined("googleCalendar.settings")}
              </h3>
            </div>
            <button
              onClick={() => setIsGoogleCalendarOpen(false)}
              className="w-8 h-8 rounded-lg bg-white/90 dark:bg-zinc-800/90 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
              aria-label="Close calendar panel"
            >
              ×
            </button>
          </div>
          <div className="p-3 sm:p-4 max-h-[80vh] overflow-y-auto overscroll-contain">
            <GoogleCalendarPanel
              eventId={eventId}
              googleCalendarStatus={googleCalendarStatus}
              googleCalendarLoading={googleCalendarLoading}
              conflictingSlotIds={conflictingSlotIds}
              loadingGoogleCalendarEvents={loadingGoogleCalendarEvents}
              showGoogleCalendar={showGoogleCalendar}
              setShowGoogleCalendar={setShowGoogleCalendar}
              connectGoogleCalendar={connectGoogleCalendar}
              disconnectGoogleCalendar={disconnectGoogleCalendar}
              markConflictsAsUnavailable={markConflictsAsUnavailable}
            />
          </div>
        </BottomSheet>
      </div>
    </div>
  );
}
