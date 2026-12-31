"use client";

import {
  Fragment,
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import { useLocale } from "next-intl";
import { ResultsAvailabilityMode, SlotRangeInfo } from "./types";
import { getHeatmapClasses } from "./HeatMapLegend";
import { SlotDetailModal } from "./slot-detail-modal";
import { ResultsGridToolsMenu } from "./ResultsGridToolsMenu";
import { useResultsAvailabilityMetrics } from "./hooks/useResultsAvailabilityMetrics";
import {
  AxisGap,
  DateHeader,
  DatePagination,
  TimeColumn,
} from "@/features/time-grid/ui";
import { formatMinutesToTime } from "@/lib/time/minuteOfDay";
import { Z_INDEX } from "@/lib/ui/zIndex";
import { formatAxisSpansLabel } from "@/lib/event/event-presentation";
import { isAxisGap } from "@/lib/event/axisSpan";
import {
  useResponsiveGrid,
  usePaginatedDates,
  useMergedTimeRowsModel,
  useSlotGridModel,
} from "../hooks";
import { TimeSlot, Vote, Participant } from "../types";
import type { TimeGranularity } from "@/types/event";
import {
  SelectionRange,
  useResultsRangeSelection,
} from "./hooks/useResultsRangeSelection";
import {
  CELL_SELECTION_STYLES,
  type CellSelectionState,
} from "./cellSelectionStyles";

interface ResultsHeatmapGridProps {
  slots: TimeSlot[];
  /** Votes grouped by slotId (passed in from ResultsView). */
  votesBySlot: Record<string, Vote[]>;
  participants: Participant[];
  selectedParticipants: Set<string>;
  maxVotes: number;
  mode: ResultsAvailabilityMode;
  onModeChange: (mode: ResultsAvailabilityMode) => void;
  granularity: TimeGranularity;
  onGranularityChange: (granularity: TimeGranularity) => void;
  // Host-only props for adding time ranges to event time
  canAddToEventTime?: boolean;
  isVotingPhase?: boolean;
  onAddToEventTime?: (info: SlotRangeInfo) => Promise<boolean>;
  // Committed slot IDs to display with persistent highlight
  committedSlotIds?: Set<string>;
  // Staged slot IDs to display with draft highlight
  stagedSlotIds?: Set<string> | null;
  // Baseline slot IDs used to tell whether staged slots are newly added
  stagedBaselineSlotIds?: Set<string> | null;
  getShareableLink: () => string;
  onCopyShareLink: () => void;
  linkCopied: boolean;
}

export function ResultsHeatmapGrid({
  slots,
  votesBySlot,
  participants,
  selectedParticipants,
  maxVotes,
  mode,
  onModeChange,
  granularity,
  onGranularityChange,
  canAddToEventTime = false,
  isVotingPhase = false,
  onAddToEventTime,
  committedSlotIds,
  stagedSlotIds,
  stagedBaselineSlotIds,
  getShareableLink,
  onCopyShareLink,
  linkCopied,
}: ResultsHeatmapGridProps) {
  const locale = useLocale();
  const gridRef = useRef<HTMLDivElement>(null);
  const stickySentinelRef = useRef<HTMLDivElement>(null);
  const [isStickyActive, setIsStickyActive] = useState(false);
  const { datesPerPage, slotHeight } = useResponsiveGrid();

  // Modal state
  const [modalData, setModalData] = useState<{
    dateLabel: string;
    isRange: boolean;
    timeLabel: string;
    voters: Vote[];
    nonVoters: Participant[];
    rangeInfo: SlotRangeInfo;
  } | null>(null);

  const { slotsByDate, dates, columns, timeSlots } = useSlotGridModel({
    slots,
  });
  // Merged rows for granularity (using shared hook)
  const { mergedTimeRows } = useMergedTimeRowsModel({ timeSlots, granularity });

  // Use paginated dates hook (handles page clamping automatically)
  const { paginatedDates, currentPage, setCurrentPage } = usePaginatedDates({
    dates,
    datesPerPage,
  });

  // buildAxisColumns maps over `dates`, so the two stay 1:1 and index-aligned.
  const paginatedColumns = useMemo(() => {
    const byKey = new Map(columns.map((column) => [column.key, column]));
    return paginatedDates.flatMap((dateKey) => {
      const column = byKey.get(dateKey);
      return column ? [column] : [];
    });
  }, [columns, paginatedDates]);

  const gapBefore = useMemo(
    () =>
      paginatedColumns.map(
        (column, index) =>
          index > 0 && isAxisGap(paginatedColumns[index - 1].axis, column.axis),
      ),
    [paginatedColumns],
  );

  const {
    getCellCount,
    getAvailableVotesForRange,
    getUnavailableParticipantsForRange,
    getSlotIdsFromRange,
    notVotedParticipants,
    votedCount,
  } = useResultsAvailabilityMetrics({
    slotsByDate,
    dates,
    mergedTimeRows,
    votesBySlot,
    participants,
    selectedParticipants,
  });

  const getCellSelectionState = useCallback(
    (slotIndices: number[], dateKey: string): CellSelectionState => {
      const slotIds = slotIndices
        .map((idx) => slotsByDate[dateKey]?.[idx]?.id)
        .filter((slotId): slotId is string => Boolean(slotId));

      const hasCommitted = Boolean(
        committedSlotIds &&
          slotIds.some((slotId) => committedSlotIds.has(slotId)),
      );
      const hasStaged = Boolean(
        stagedSlotIds && slotIds.some((slotId) => stagedSlotIds.has(slotId)),
      );
      const hasStagedBaseline = Boolean(
        stagedBaselineSlotIds &&
          slotIds.some((slotId) => stagedBaselineSlotIds.has(slotId)),
      );
      const hasStagedRemoved = Boolean(
        stagedBaselineSlotIds &&
          stagedSlotIds &&
          slotIds.some(
            (slotId) =>
              stagedBaselineSlotIds.has(slotId) && !stagedSlotIds.has(slotId),
          ),
      );

      if (stagedSlotIds) {
        if (hasStaged && !hasStagedBaseline) return "staged-add";
        if (hasStagedRemoved) return "staged-remove";
        if (hasCommitted || hasStagedBaseline) return "committed";
        return "none";
      }

      return hasCommitted ? "committed" : "none";
    },
    [committedSlotIds, stagedBaselineSlotIds, stagedSlotIds, slotsByDate],
  );

  // Get selected cell boundaries for border rendering
  const getSelectedCellBoundaries = useCallback(
    (
      rowIndex: number,
      dateIndex: number,
      slotIndices: number[],
      dateKey: string,
      targetState: CellSelectionState,
    ): {
      isTop: boolean;
      isBottom: boolean;
      isLeft: boolean;
      isRight: boolean;
    } => {
      if (targetState === "none") {
        return { isTop: false, isBottom: false, isLeft: false, isRight: false };
      }

      if (getCellSelectionState(slotIndices, dateKey) !== targetState) {
        return { isTop: false, isBottom: false, isLeft: false, isRight: false };
      }

      // Check adjacent cells
      const checkAdjacentSelected = (rIdx: number, dIdx: number): boolean => {
        const adjDateKey = paginatedDates[dIdx];
        const adjRow = mergedTimeRows[rIdx];
        if (!adjDateKey || !adjRow) return false;
        return (
          getCellSelectionState(adjRow.slotIndices, adjDateKey) === targetState
        );
      };

      const isTop =
        rowIndex === 0 || !checkAdjacentSelected(rowIndex - 1, dateIndex);
      const isBottom =
        rowIndex === mergedTimeRows.length - 1 ||
        !checkAdjacentSelected(rowIndex + 1, dateIndex);
      const isLeft =
        dateIndex === 0 ||
        gapBefore[dateIndex] ||
        !checkAdjacentSelected(rowIndex, dateIndex - 1);
      const isRight =
        dateIndex === paginatedDates.length - 1 ||
        gapBefore[dateIndex + 1] ||
        !checkAdjacentSelected(rowIndex, dateIndex + 1);

      return { isTop, isBottom, isLeft, isRight };
    },
    [getCellSelectionState, paginatedDates, mergedTimeRows, gapBefore],
  );

  // Show modal with selection data
  const showModalForSelection = useCallback(
    (range: SelectionRange) => {
      const voters = getAvailableVotesForRange(range.cells);
      const nonVoters = getUnavailableParticipantsForRange(range.cells);
      const slotIds = getSlotIdsFromRange(range.cells);

      // Format time label
      const timeLabel = `${formatMinutesToTime(range.startTime)} - ${formatMinutesToTime(range.endTime)}`;

      setModalData({
        dateLabel: formatAxisSpansLabel(range.axes, locale),
        isRange: new Set(range.cells.map((cell) => cell.dateKey)).size > 1,
        timeLabel,
        voters,
        nonVoters,
        rangeInfo: {
          axes: range.axes,
          startTime: range.startTime,
          endTime: range.endTime,
          slotIds,
        },
      });
    },
    [
      getAvailableVotesForRange,
      getUnavailableParticipantsForRange,
      getSlotIdsFromRange,
      locale,
    ],
  );

  const {
    isDragging,
    rectBounds,
    isInDragRectangle,
    handleCellClick,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
  } = useResultsRangeSelection({
    gridRef,
    mergedTimeRows,
    paginatedColumns,
    onRangeSelect: showModalForSelection,
  });
  const maxHeatmapCount = mode === "available" ? maxVotes : votedCount;
  const firstTimeLabel =
    mergedTimeRows.length > 0
      ? formatMinutesToTime(mergedTimeRows[0].startMinute)
      : undefined;

  useEffect(() => {
    const sentinel = stickySentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const active =
          !entry.isIntersecting && entry.boundingClientRect.top < 0;
        setIsStickyActive(active);
      },
      { threshold: [0, 1] },
    );

    observer.observe(sentinel);
    return () => {
      observer.disconnect();
      setIsStickyActive(false);
    };
  }, []);

  return (
    <div className="space-y-0">
      <div ref={stickySentinelRef} className="h-px" aria-hidden />

      <div
        className={`sticky top-0 ${Z_INDEX.GRID_BASE} bg-white/100 dark:bg-zinc-900/100 backdrop-blur supports-[backdrop-filter]:bg-white/100 dark:supports-[backdrop-filter]:bg-zinc-900/100 space-y-2 sm:space-y-3`}
      >
        <div className="h-3" />
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <DatePagination
              columns={columns}
              currentPage={currentPage}
              datesPerPage={datesPerPage}
              onPageChange={setCurrentPage}
            />
          </div>
          <ResultsGridToolsMenu
            mode={mode}
            onModeChange={onModeChange}
            granularity={granularity}
            onGranularityChange={onGranularityChange}
            getShareableLink={getShareableLink}
            onCopyShareLink={onCopyShareLink}
            linkCopied={linkCopied}
          />
        </div>

        <DateHeader
          columns={paginatedColumns}
          selectable={false}
          firstTimeLabel={firstTimeLabel}
          isStickyActive={isStickyActive}
        />
      </div>

      {/* Grid */}
      <div
        ref={gridRef}
        className="select-none touch-pan-y"
        style={{ "--slot-height": slotHeight } as React.CSSProperties}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div className="relative">
          {/* Time slots grid */}
          <div className="flex touch-pan-y">
            <TimeColumn
              mergedTimeRows={mergedTimeRows}
              slotHeight={slotHeight}
              showFirstBoundaryLabel={false}
            />

            {/* Slots grid */}
            <div
              data-grid="slots"
              className="flex-1 touch-none border border-gray-200 dark:border-zinc-700 overflow-hidden"
            >
              {mergedTimeRows.map((row, rowIndex) => (
                <div key={rowIndex} className="flex">
                  {paginatedColumns.map((column, dateIndex) => {
                    const dateKey = column.key;
                    const cellCount = getCellCount(rowIndex, dateKey, mode);
                    const colors = getHeatmapClasses(
                      cellCount,
                      maxHeatmapCount,
                      mode,
                    );
                    const hasVotes = cellCount > 0;
                    const inSelection =
                      isDragging && isInDragRectangle(rowIndex, dateIndex);

                    // Check if this cell is part of selected event times
                    const selectionState = getCellSelectionState(
                      row.slotIndices,
                      dateKey,
                    );
                    const selectionStyle =
                      selectionState === "none"
                        ? null
                        : CELL_SELECTION_STYLES[selectionState];
                    const selectedBoundaries = getSelectedCellBoundaries(
                      rowIndex,
                      dateIndex,
                      row.slotIndices,
                      dateKey,
                      selectionState,
                    );

                    // Determine border classes for selection rectangle (drag selection)
                    let selectionBorderClasses = "";
                    if (isDragging && rectBounds && inSelection) {
                      const isTop = rowIndex === rectBounds.minRow;
                      const isBottom = rowIndex === rectBounds.maxRow;
                      const isLeft =
                        dateIndex === rectBounds.minDate ||
                        gapBefore[dateIndex];
                      const isRight =
                        dateIndex === rectBounds.maxDate ||
                        gapBefore[dateIndex + 1];

                      const borders = [];
                      if (isTop) borders.push("border-t-2 border-t-blue-500");
                      if (isBottom)
                        borders.push("border-b-2 border-b-blue-500");
                      if (isLeft) borders.push("border-l-2 border-l-blue-500");
                      if (isRight) borders.push("border-r-2 border-r-blue-500");
                      selectionBorderClasses = borders.join(" ");
                    }

                    // Determine border classes for selected event times (persistent highlight)
                    let selectedEventTimeBorderClasses = "";
                    if (selectionStyle && !inSelection) {
                      const borders = [];
                      if (selectedBoundaries.isTop)
                        borders.push(`border-t-2 ${selectionStyle.border}`);
                      if (selectedBoundaries.isBottom)
                        borders.push(`border-b-2 ${selectionStyle.border}`);
                      if (selectedBoundaries.isLeft)
                        borders.push(`border-l-2 ${selectionStyle.border}`);
                      if (selectedBoundaries.isRight)
                        borders.push(`border-r-2 ${selectionStyle.border}`);
                      if (selectionStyle.borderStyle)
                        borders.push(selectionStyle.borderStyle);
                      selectedEventTimeBorderClasses = borders.join(" ");
                    }

                    return (
                      <Fragment key={`${dateKey}-${rowIndex}`}>
                        {gapBefore[dateIndex] && <AxisGap />}
                        <div
                          data-cell
                          data-row={rowIndex}
                          data-date={dateIndex}
                          onClick={() =>
                            handleCellClick(column, rowIndex, row.slotIndices)
                          }
                          onMouseDown={(e) =>
                            handleMouseDown(rowIndex, dateIndex, e)
                          }
                          onTouchStart={(e) =>
                            handleTouchStart(rowIndex, dateIndex, e)
                          }
                          onTouchMove={handleTouchMove}
                          onTouchEnd={handleTouchEnd}
                          className={`
                          flex-1 min-w-0 h-10 sm:h-11 relative
                          cursor-pointer transition-all duration-75
                          ${!inSelection && !selectionStyle ? "border-r border-b border-gray-100 dark:border-zinc-800" : ""}
                          ${colors.bg}
                          ${inSelection ? `bg-blue-200 dark:bg-blue-800/50 ${selectionBorderClasses}` : ""}
                          ${selectionStyle && !inSelection ? selectedEventTimeBorderClasses : ""}
                          ${!isDragging ? "hover:ring-2 hover:ring-blue-400 dark:hover:ring-blue-500 hover:z-10" : ""}
                        `}
                        >
                          {/* Selected event time indicator */}
                          {selectionStyle && !inSelection && (
                            <div
                              className={`absolute inset-0 pointer-events-none ${selectionStyle.fill}`}
                            />
                          )}

                          {/* Vote count */}
                          {hasVotes && !inSelection && (
                            <div
                              className={`
                              absolute inset-0 flex items-center justify-center pointer-events-none
                              text-xs sm:text-sm font-semibold
                              ${selectionStyle ? selectionStyle.text : colors.text}
                            `}
                            >
                              {cellCount}
                            </div>
                          )}
                          {inSelection && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-300">
                              {cellCount}
                            </div>
                          )}
                        </div>
                      </Fragment>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Slot Detail Modal */}
      {modalData && (
        <SlotDetailModal
          isOpen={!!modalData}
          onClose={() => setModalData(null)}
          dateLabel={modalData.dateLabel}
          isRange={modalData.isRange}
          timeLabel={modalData.timeLabel}
          voters={modalData.voters}
          nonVoters={modalData.nonVoters}
          notVoted={notVotedParticipants}
          totalFiltered={selectedParticipants.size}
          mode={mode}
          canAddToEventTime={canAddToEventTime}
          isVotingPhase={isVotingPhase}
          rangeInfo={modalData.rangeInfo}
          onAddToEventTime={onAddToEventTime}
        />
      )}
    </div>
  );
}
