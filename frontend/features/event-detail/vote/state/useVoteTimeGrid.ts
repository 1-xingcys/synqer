"use client";

import { useState, useMemo, useCallback } from "react";
import { groupVotesBySlot } from "@/lib/event/votesBySlot";
import type { VoteTimeGridProps } from "../types";
import { useGoogleCalendarConflicts } from "./useGoogleCalendarConflicts";
import { useTimeGridDrag } from "./useTimeGridDrag";
import { useMergedTimeRows } from "@/components/time-grid/hooks/useMergedTimeRows";
import { useResponsiveGrid } from "@/components/time-grid/hooks/useResponsiveGrid";
import { usePaginatedDates } from "@/components/time-grid/hooks/usePaginatedDates";
import type { CommitFeedback } from "../types";
import { useGoogleCalendarCells } from "./useGoogleCalendarCells";
import { useSlotCellData } from "./useSlotCellData";
import { useSlotMatrixRows } from "./useSlotMatrixRows";
import { useTimeGridColumns } from "@/components/time-grid/hooks/useTimeGridColumns";
import { useMyVote } from "./useMyVote";
import { VoteMode, type TimeGranularity } from "@/types/event";
import type { GridAxisColumn } from "@/components/time-grid/types";

interface UseVoteTimeGridResult {
  selection: {
    voteMode: VoteMode;
    setVoteMode: (mode: VoteMode) => void;
    clearSelection: () => void;
    selectAll: () => void;
    hasStagedVoteDraft: boolean;
    commitStagedVotes: () => void;
    isCommitting: boolean;
    commitFeedback: CommitFeedback;
    isDayFullySelected: (dateKey: string) => boolean;
    selectEntireDay: (dateKey: string) => void;
  };
  pagination: {
    columns: GridAxisColumn[];
    dates: string[];
    paginatedDates: string[];
    currentPage: number;
    datesPerPage: number;
    handlePageChange: (newPage: number) => void;
  };
  matrix: {
    granularity: TimeGranularity;
    setGranularity: (granularity: TimeGranularity) => void;
    slotHeight: string;
    mergedTimeRows: ReturnType<typeof useMergedTimeRows>["mergedTimeRows"];
    slotMatrixRows: ReturnType<typeof useSlotMatrixRows>;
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
  ...session
}: Omit<VoteTimeGridProps, "votingDeadline">): UseVoteTimeGridResult {
  const { slots, votes, eventId } = session;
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
    applyConflicts,
    hasStagedVoteDraft,
    commitFeedback,
    commitStagedVotes,
    isCommitting,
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

  const votesBySlot = useMemo(() => groupVotesBySlot(votes), [votes]);

  const { getCellData } = useSlotCellData({
    mergedTimeRows,
    paginatedDates,
    slotsByDate,
    votesBySlot,
  });

  const slotMatrixRows = useSlotMatrixRows({
    mergedTimeRows,
    paginatedDates,
    slotsByDate,
    displaySelection,
    committedDisplaySelection,
    hasStagedVoteDraft,
    dragRect,
    getCellData,
    getGoogleCalendarCell,
  });

  const markConflictsAsUnavailable = useCallback(() => {
    applyConflicts(conflictingSlotIds);
  }, [applyConflicts, conflictingSlotIds]);

  const handlePageChange = useCallback(
    (newPage: number) => {
      setCurrentPage(newPage);
    },
    [setCurrentPage],
  );

  return {
    selection: {
      voteMode,
      setVoteMode,
      clearSelection,
      selectAll,
      hasStagedVoteDraft,
      commitStagedVotes,
      isCommitting,
      commitFeedback,
      isDayFullySelected: (dateKey) => isGroupSelected(slotIdsOfDate(dateKey)),
      selectEntireDay: (dateKey) => toggleGroup(slotIdsOfDate(dateKey)),
    },
    pagination: {
      columns,
      dates,
      paginatedDates,
      currentPage,
      datesPerPage,
      handlePageChange,
    },
    matrix: {
      granularity,
      setGranularity,
      slotHeight,
      mergedTimeRows,
      slotMatrixRows,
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
