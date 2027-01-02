"use client";

import { useState, useCallback } from "react";
import type { VoteTimeGridProps } from "../types";
import type { DemoGridState } from "../guide/logic/demoFrames";
import { useGoogleCalendarConflicts } from "../google-calendar/useGoogleCalendarConflicts";
import { useTimeGridDrag } from "../time-grid/state/useTimeGridDrag";
import { useMergedTimeRows } from "@/components/time-grid/hooks/useMergedTimeRows";
import { useResponsiveGrid } from "@/components/time-grid/hooks/useResponsiveGrid";
import { usePaginatedDates } from "@/components/time-grid/hooks/usePaginatedDates";
import type { CommitFeedback, ModeNotice } from "../types";
import { useGoogleCalendarCells } from "../time-grid/state/useGoogleCalendarCells";
import { useSlotCellData } from "../time-grid/state/useSlotCellData";
import { useSlotMatrixRows } from "../time-grid/state/useSlotMatrixRows";
import { useTimeGridColumns } from "@/components/time-grid/hooks/useTimeGridColumns";
import { useMyVote } from "./useMyVote";
import { usePagePeek } from "../time-grid/state/usePagePeek";
import { useUnseenPage } from "../time-grid/state/useUnseenPage";
import type { SlotMatrixCell } from "../time-grid/logic/slotMatrixRows";
import { VoteMode, type TimeGranularity } from "@/types/event";
import type { GridAxisColumn } from "@/components/time-grid/types";

const NOTHING_COMMITTED: ReadonlySet<string> = new Set();

interface UseVoteTimeGridProps
  extends Omit<VoteTimeGridProps, "votingDeadline"> {
  /** Shown in place of the vote, without changing it. */
  demoGrid: DemoGridState | null;
}

interface UseVoteTimeGridResult {
  selection: {
    voteMode: VoteMode;
    setVoteMode: (mode: VoteMode) => void;
    clearSelection: () => void;
    selectAll: () => void;
    markAllAvailable: () => void;
    isMarkingAllAvailable: boolean;
    hasStagedVoteDraft: boolean;
    commitStagedVotes: () => void;
    isCommitting: boolean;
    commitFeedback: CommitFeedback;
    hasSaveFailed: boolean;
    modeNotice: ModeNotice | null;
    clearModeNotice: () => void;
    isDayFullySelected: (dateKey: string) => boolean;
    selectEntireDay: (dateKey: string) => void;
  };
  pagination: {
    columns: GridAxisColumn[];
    dates: string[];
    paginatedDates: string[];
    currentPage: number;
    datesPerPage: number;
    setCurrentPage: (page: number) => void;
    /** The page to lead a first-time voter to. */
    unseenPage: number | null;
    /** The first column of the next page. */
    peekColumn: GridAxisColumn | undefined;
  };
  matrix: {
    granularity: TimeGranularity;
    setGranularity: (granularity: TimeGranularity) => void;
    slotHeight: string;
    mergedTimeRows: ReturnType<typeof useMergedTimeRows>["mergedTimeRows"];
    slotMatrixRows: ReturnType<typeof useSlotMatrixRows>;
    peekCells: SlotMatrixCell[];
    isDragging: boolean;
    handleGridMouseUp: () => void;
    handleMergedMouseDown: (
      rowIndex: number,
      dateIndex: number,
      e: React.MouseEvent,
    ) => void;
    handleMergedMouseEnter: (rowIndex: number, dateIndex: number) => void;
    handleMergedTouchStart: (
      rowIndex: number,
      dateIndex: number,
      e: React.TouchEvent,
    ) => void;
    handleMergedTouchMove: (e: React.TouchEvent) => void;
    handleMergedTouchEnd: () => void;
    handleMergedClick: (rowIndex: number, dateIndex: number) => void;
  };
  googleCalendar: {
    googleCalendarStatus: { connected: boolean; googleEmail?: string } | null;
    googleCalendarLoading: boolean;
    googleCalendarEvents: ReturnType<
      typeof useGoogleCalendarConflicts
    >["googleCalendarEvents"];
    conflictingSlotIds: string[];
    loadingGoogleCalendarEvents: boolean;
    showGoogleCalendar: boolean;
    setShowGoogleCalendar: (show: boolean) => void;
    isGoogleCalendarSupported: boolean;
    connectGoogleCalendar: () => void;
    disconnectGoogleCalendar: () => Promise<void>;
    markConflictsAsUnavailable: () => void;
  };
}

/**
 * Orchestration for VoteTimeGrid:
 * wires the child hooks together and exposes the state, derived data and
 * interaction handlers the view needs.
 */
export function useVoteTimeGrid({
  timeZone,
  capabilities,
  defaultGranularity,
  demoGrid,
  ...session
}: UseVoteTimeGridProps): UseVoteTimeGridResult {
  const { slots, eventId } = session;
  const [granularity, setGranularity] =
    useState<TimeGranularity>(defaultGranularity);
  const { datesPerPage, slotHeight } = useResponsiveGrid();

  const {
    voteMode,
    setVoteMode,
    displaySelection: modeDisplaySelection,
    committedDisplaySelection,
    commitDisplaySelectionChange,
    toggleGroup,
    isGroupSelected,
    clearSelection,
    selectAll,
    markAllAvailable,
    isMarkingAllAvailable,
    applyConflicts,
    hasStagedVoteDraft,
    commitFeedback,
    hasSaveFailed,
    commitStagedVotes,
    isCommitting,
    modeNotice,
    clearModeNotice,
  } = useMyVote(session);

  const { slotsByDate, dates, columns, timeSlots } = useTimeGridColumns({
    slots,
  });

  const slotIdsOfDate = (dateKey: string) =>
    (slotsByDate[dateKey] ?? []).map((slot) => slot.id);

  const { mergedTimeRows } = useMergedTimeRows({
    timeSlots,
    granularity,
  });

  const { paginatedDates, currentPage, setCurrentPage } = usePaginatedDates({
    dates,
    datesPerPage,
  });

  const {
    isDragging,
    displaySelection,
    dragRect,
    handleMouseDown: handleMergedMouseDown,
    handleMouseEnter: handleMergedMouseEnter,
    handleMouseUp: handleMergedMouseUp,
    handleTouchStart: handleMergedTouchStart,
    handleTouchMove: handleMergedTouchMove,
    handleTouchEnd: handleMergedTouchEnd,
    handleClick: handleMergedClick,
  } = useTimeGridDrag({
    selectedSlots: modeDisplaySelection,
    mergedTimeRows,
    slotsByDate,
    paginatedDates,
    onSelectionCommit: commitDisplaySelectionChange,
  });

  const {
    googleCalendarStatus,
    googleCalendarLoading,
    googleCalendarEvents,
    conflictingSlotIds,
    loadingGoogleCalendarEvents,
    showGoogleCalendar,
    googleCalendarEventsBySlot,
    setShowGoogleCalendar,
    connectGoogleCalendar,
    disconnectGoogleCalendar,
  } = useGoogleCalendarConflicts({
    eventId,
    slots,
    timeZone,
    enabled: capabilities.supportsCalendarConflict,
  });

  const { getGoogleCalendarCell } = useGoogleCalendarCells({
    mergedTimeRows,
    paginatedDates,
    slotsByDate,
    googleCalendarEventsBySlot,
  });

  const { getCellData } = useSlotCellData({
    mergedTimeRows,
    dates: paginatedDates,
    slotsByDate,
  });

  const shownGrid = demoGrid
    ? {
        displaySelection: demoGrid.slotIds,
        committedDisplaySelection: NOTHING_COMMITTED,
        dragRect: demoGrid.dragRect,
      }
    : { displaySelection, committedDisplaySelection, dragRect };
  const isDayFullySelected = (dateKey: string) => {
    const slotIds = slotIdsOfDate(dateKey);
    return demoGrid
      ? slotIds.every((id) => demoGrid.slotIds.has(id))
      : isGroupSelected(slotIds);
  };

  const slotMatrixRows = useSlotMatrixRows({
    mergedTimeRows,
    dates: paginatedDates,
    slotsByDate,
    ...shownGrid,
    getCellData,
    getGoogleCalendarCell,
  });

  const { peekColumn, peekCells } = usePagePeek({
    columns,
    currentPage,
    datesPerPage,
    mergedTimeRows,
    slotsByDate,
    displaySelection: shownGrid.displaySelection,
    committedDisplaySelection: shownGrid.committedDisplaySelection,
    getGoogleCalendarCell,
  });

  const markConflictsAsUnavailable = useCallback(() => {
    applyConflicts(conflictingSlotIds);
  }, [applyConflicts, conflictingSlotIds]);

  const hasSelection = (date: string) =>
    slotIdsOfDate(date).some((slotId) => modeDisplaySelection.has(slotId));
  const unseenPage = useUnseenPage({
    dates,
    datesPerPage,
    currentPage,
    paginatedDates,
    hasVoted: session.currentUserHasVoted,
    hasSelection,
  });

  return {
    selection: {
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
      selectEntireDay: (dateKey) => toggleGroup(slotIdsOfDate(dateKey)),
    },
    pagination: {
      columns,
      dates,
      paginatedDates,
      currentPage,
      datesPerPage,
      setCurrentPage,
      unseenPage,
      peekColumn,
    },
    matrix: {
      granularity,
      setGranularity,
      slotHeight,
      mergedTimeRows,
      slotMatrixRows,
      peekCells,
      isDragging,
      handleGridMouseUp: handleMergedMouseUp,
      handleMergedMouseDown,
      handleMergedMouseEnter,
      handleMergedTouchStart,
      handleMergedTouchMove,
      handleMergedTouchEnd,
      handleMergedClick,
    },
    googleCalendar: {
      googleCalendarStatus,
      googleCalendarLoading,
      googleCalendarEvents,
      conflictingSlotIds,
      loadingGoogleCalendarEvents,
      showGoogleCalendar,
      setShowGoogleCalendar,
      isGoogleCalendarSupported: capabilities.supportsCalendarConflict,
      connectGoogleCalendar,
      disconnectGoogleCalendar,
      markConflictsAsUnavailable,
    },
  };
}
