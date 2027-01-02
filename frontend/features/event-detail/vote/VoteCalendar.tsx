"use client";

import { useMemo, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { MonthCalendar, weekdayOf } from "@/components/month-calendar";
import { SUNDAY_FIRST_WEEKDAYS } from "@/lib/event/event-time";
import { calendarDayParts, type CalendarDay } from "@/lib/time";
import { cn } from "@/lib/ui/utils";
import { Z_INDEX } from "@/lib/ui/zIndex";
import type { Weekday } from "@/types/event";
import {
  buildDayCalendar,
  slotIdsOfDays,
} from "@/features/event-detail/dayCalendar";
import type { VoteCalendarProps } from "./types";
import { GridLegend } from "./ui/GridLegend";
import { GridToolsMenu } from "./ui/GridToolsMenu";
import { VoteStatusBar } from "./ui/VoteStatusBar";
import { VoteGuide } from "./guide/ui/VoteGuide";
import { VoteInstruction } from "./ui/VoteInstruction";
import { useRevealOnChange } from "@/features/event-detail/useRevealOnChange";
import { VOTE_REVEAL_MS } from "./ui/ModeNoticeBand";
import { useMyVote } from "./state/useMyVote";
import { useVoteGuide } from "./guide/state/useVoteGuide";
import { VOTE_CELL_STYLES } from "@/components/event/voteCellStyles";
import { getVoteCellState, type VoteChange } from "./logic/voteChange";
import { VoteChangeMark } from "./ui/VoteChangeMark";

/** Voting on an all-day event: one cell per candidate day. */
export function VoteCalendar({
  votingDeadline,
  ...session
}: VoteCalendarProps) {
  const { slots, currentUserHasVoted, hasSeenVoteGuide } = session;
  const t = useTranslations("joined");
  const locale = useLocale();
  const {
    voteMode,
    setVoteMode,
    displaySelection,
    committedDisplaySelection,
    flipSlots,
    toggleGroup,
    selectAll,
    markAllAvailable,
    isMarkingAllAvailable,
    clearSelection,
    hasStagedVoteDraft,
    commitFeedback,
    hasSaveFailed,
    commitStagedVotes,
    isCommitting,
    modeNotice,
    clearModeNotice,
  } = useMyVote(session);
  const weeksRef = useRevealOnChange(voteMode, VOTE_REVEAL_MS);
  const weekdaysRef = useRef<HTMLDivElement>(null);
  const toolsRef = useRef<HTMLButtonElement>(null);
  const modesRef = useRef<HTMLDivElement>(null);
  const guide = useVoteGuide(hasSeenVoteGuide);
  const guideTargets = {
    datesRef: weekdaysRef,
    cellsRef: weeksRef,
    toolsRef,
    modesRef,
  };

  const calendar = useMemo(
    () => buildDayCalendar(slots, locale),
    [slots, locale],
  );
  const { slotIdByDay } = calendar;

  const { demoGrid } = guide;
  const getShownDay = (slotId: string, isInDrag: boolean) => {
    if (demoGrid) {
      const isOn = demoGrid.slotIds.has(slotId);
      return { isOn, wasOn: false, inDrag: demoGrid.isDragging && isOn };
    }
    return {
      // A drag flips every day it covers, so preview the flipped state.
      isOn: displaySelection.has(slotId) !== isInDrag,
      wasOn: committedDisplaySelection.has(slotId),
      inDrag: isInDrag,
    };
  };

  const isSelected = (day: CalendarDay) => {
    const slotId = slotIdByDay.get(day);
    return slotId !== undefined && displaySelection.has(slotId);
  };

  const toggleWeekday = (weekday: Weekday) =>
    toggleGroup(
      slotIdsOfDays(
        calendar,
        [...slotIdByDay.keys()].filter((day) => weekdayOf(day) === weekday),
      ),
    );

  return (
    <div className="space-y-4 sm:space-y-6">
      <VoteGuide
        step={guide.step}
        slotUnit="DAY"
        voteMode={voteMode}
        targets={guideTargets}
        onNext={guide.showNextStep}
        onClose={guide.closeGuide}
        onDemoGridChange={guide.setDemoGrid}
      />
      <VoteInstruction
        slotUnit="DAY"
        voteMode={voteMode}
        votingDeadline={votingDeadline}
        modeNotice={modeNotice}
        onModeNoticeEnd={clearModeNotice}
      />
      <div
        className={`relative ${Z_INDEX.GRID_BASE} bg-white dark:bg-zinc-900 shadow rounded-lg border border-gray-200 dark:border-zinc-800 px-2 pb-2 sm:px-6 sm:pb-6`}
      >
        <MonthCalendar
          weekdaysRef={weekdaysRef}
          weeksRef={weeksRef}
          sections={calendar.sections}
          weekHeightRem={3.5}
          weekdays={SUNDAY_FIRST_WEEKDAYS}
          locale={locale}
          label={calendar.label}
          renderToolbar={(month) => (
            <>
              <VoteStatusBar
                hasStagedVoteDraft={hasStagedVoteDraft}
                hasCommittedVote={currentUserHasVoted}
                isCommitting={isCommitting}
                commitFeedback={commitFeedback}
                hasSaveFailed={hasSaveFailed}
                onCommit={commitStagedVotes}
                voteMode={voteMode}
                slotUnit="DAY"
                onMarkAllAvailable={markAllAvailable}
                isMarkingAllAvailable={isMarkingAllAvailable}
              />
              <div className="flex items-center justify-between gap-2 py-2">
                <span className="px-1 text-sm font-medium">{month}</span>
                <GridToolsMenu
                  triggerRef={toolsRef}
                  modesRef={modesRef}
                  isShownByGuide={guide.step === "tools"}
                  onOpenGuide={guide.openGuide}
                  slotUnit="DAY"
                  voteMode={voteMode}
                  onModeChange={setVoteMode}
                  onSelectAll={selectAll}
                  onClearSelection={clearSelection}
                />
              </div>
            </>
          )}
          isSelectable={(day) => slotIdByDay.has(day)}
          isPressed={isSelected}
          onPick={(days) => flipSlots(slotIdsOfDays(calendar, days))}
          weekdayAction={{
            label: (weekday) => t("toggleWeekday", { weekday }),
            onPick: toggleWeekday,
          }}
          renderDay={(day, { inDrag: isInDrag, selectable }) => {
            const slotId = slotIdByDay.get(day);
            if (!selectable || !slotId) {
              return (
                <span className="flex size-full items-center justify-center text-sm text-muted-foreground opacity-40">
                  {calendarDayParts(day).day}
                </span>
              );
            }

            const { isOn, wasOn, inDrag } = getShownDay(slotId, isInDrag);
            const change: VoteChange =
              isOn === wasOn ? "none" : isOn ? "added" : "removed";
            const state = getVoteCellState({ isSelected: isOn, change });
            const style = VOTE_CELL_STYLES[voteMode][state];
            return (
              <span
                data-slot-id={slotId}
                className={cn(
                  "relative flex size-full items-center justify-center rounded-md border border-gray-200 text-sm font-medium transition-colors duration-75 dark:border-zinc-700",
                  style.fill,
                  state === "committed" && "text-white",
                  state === "staged" && "text-zinc-900",
                  inDrag && "border-blue-500 dark:border-blue-400",
                )}
              >
                {calendarDayParts(day).day}
                <VoteChangeMark
                  change={change}
                  state={state}
                  voteMode={voteMode}
                />
              </span>
            );
          }}
        />

        <div className="mt-2 sm:mt-4">
          <GridLegend
            voteMode={voteMode}
            hasStagedVoteDraft={hasStagedVoteDraft}
            hasCommittedVote={currentUserHasVoted}
          />
        </div>
      </div>
    </div>
  );
}
