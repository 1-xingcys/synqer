"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { MonthGrid, weekdayOf } from "@/components/month-grid";
import { SUNDAY_FIRST_WEEKDAYS } from "@/lib/event/event-time";
import { groupVotesBySlot } from "@/lib/event/votesBySlot";
import { calendarDayParts, type CalendarDay } from "@/lib/time";
import { cn } from "@/lib/ui/utils";
import { Z_INDEX } from "@/lib/ui/zIndex";
import type { Weekday } from "@/types/event";
import {
  buildDayCalendar,
  slotIdsOfDays,
} from "@/features/event-detail/dayCalendar";
import type { DayVotingCalendarProps } from "@/components/time-grid/types";
import { GridLegend } from "./ui/GridLegend";
import { GridToolsMenu } from "./ui/GridToolsMenu";
import { VoteCommitBar } from "./ui/VoteCommitBar";
import { VoteInstruction } from "./ui/VoteInstruction";
import { useVoteSession } from "./state/useVoteSession";
import {
  VOTE_CELL_STYLES,
  type VoteCellState,
} from "@/components/event/voteCellStyles";

/** Voting on an all-day event: one cell per candidate day. */
export function DayVotingCalendar({
  votingDeadline,
  ...session
}: DayVotingCalendarProps) {
  const { slots, votes, currentUserHasVoted } = session;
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
    clearSelection,
    hasStagedVoteDraft,
    commitFeedback,
    commitStagedVotes,
    isCommitting,
  } = useVoteSession(session);

  const calendar = useMemo(
    () => buildDayCalendar(slots, locale),
    [slots, locale],
  );
  const votesBySlot = useMemo(() => groupVotesBySlot(votes), [votes]);
  const { slotIdByDay } = calendar;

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
      <VoteInstruction
        slotUnit="DAY"
        voteMode={voteMode}
        votingDeadline={votingDeadline}
      />
      <div
        className={`relative ${Z_INDEX.GRID_BASE} bg-white dark:bg-zinc-900 shadow rounded-lg border border-gray-200 dark:border-zinc-800 px-2 pb-2 sm:px-6 sm:pb-6`}
      >
        <MonthGrid
          sections={calendar.sections}
          weekHeightRem={3.5}
          weekdays={SUNDAY_FIRST_WEEKDAYS}
          locale={locale}
          label={calendar.label}
          renderToolbar={(month) => (
            <>
              <VoteCommitBar
                hasStagedVoteDraft={hasStagedVoteDraft}
                hasCommittedVote={currentUserHasVoted}
                isCommitting={isCommitting}
                commitFeedback={commitFeedback}
                onCommit={commitStagedVotes}
              />
              <div className="flex items-center justify-between gap-2 py-2">
                <span className="px-1 text-sm font-medium">{month}</span>
                <GridToolsMenu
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
          renderDay={(day, { inDrag, selectable }) => {
            const slotId = slotIdByDay.get(day);
            if (!selectable || !slotId) {
              return (
                <span className="flex size-full items-center justify-center text-sm text-muted-foreground opacity-40">
                  {calendarDayParts(day).day}
                </span>
              );
            }

            // A drag flips every day it covers, so preview the flipped state.
            const isOn = displaySelection.has(slotId) !== inDrag;
            const state: VoteCellState = !isOn
              ? "none"
              : committedDisplaySelection.has(slotId)
                ? "committed"
                : "staged";
            const style = VOTE_CELL_STYLES[voteMode][state];
            const voteCount = votesBySlot[slotId]?.length ?? 0;
            return (
              <span
                className={cn(
                  "relative flex size-full items-center justify-center rounded-md border border-gray-200 text-sm font-medium transition-colors duration-75 dark:border-zinc-700",
                  style.fill,
                  state === "committed" && "text-white",
                  state === "staged" && "text-zinc-900",
                  inDrag && "border-blue-500 dark:border-blue-400",
                )}
              >
                {calendarDayParts(day).day}
                {voteCount > 0 && (
                  <span
                    className={cn(
                      "absolute bottom-0.5 right-0.5 rounded-full px-1.5 text-[10px] leading-4",
                      style.badge,
                    )}
                  >
                    {voteCount}
                  </span>
                )}
              </span>
            );
          }}
        />

        <div className="mt-2 sm:mt-4">
          <GridLegend
            voteMode={voteMode}
            hasStagedVoteDraft={hasStagedVoteDraft}
          />
        </div>
      </div>
    </div>
  );
}
