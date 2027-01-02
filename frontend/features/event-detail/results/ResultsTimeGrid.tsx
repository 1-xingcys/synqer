"use client";

import { Fragment, useCallback, useMemo } from "react";
import { useLocale } from "next-intl";
import type { ConfirmationState, ResultsLayoutProps } from "./types";
import { getHeatmapClasses } from "./ui/HeatMapLegend";
import {
  AxisGap,
  DateHeader,
  DatePagination,
  PageWithPeek,
  PeekFade,
  TimeColumn,
} from "@/components/time-grid/ui";
import { formatMinutesToTime } from "@/lib/time/minuteOfDay";
import { Z_INDEX } from "@/lib/ui/zIndex";
import { formatMinuteRange } from "@/lib/event/event-time";
import { isAxisGap } from "@/lib/event/axisSpan";
import {
  useResponsiveGrid,
  usePageSlide,
  usePaginatedDates,
  useMergedTimeRows,
  useTimeGridColumns,
  useStickyActive,
} from "@/components/time-grid/hooks";
import type { TimeGranularity } from "@/types/event";
import {
  SelectionRange,
  useResultsRangeSelection,
} from "./state/useResultsRangeSelection";
import { selectionDateLabels } from "./logic/selectionDateLabels";
import { timeCellKey } from "./logic/timeCellKey";
import { CONFIRMATION_STYLES } from "./ui/confirmationStyles";
import { ResultsPeekCell } from "./ui/ResultsPeekCell";

interface ResultsTimeGridProps extends ResultsLayoutProps {
  granularity: TimeGranularity;
}

export function ResultsTimeGrid({
  slots,
  mode,
  maxCount,
  getCount,
  isMissingRequired,
  getConfirmationState,
  onSelect,
  granularity,
  toolsMenu,
  datesRef,
  cellsRef,
  demoCells,
}: ResultsTimeGridProps) {
  const locale = useLocale();
  const { sentinelRef, isStickyActive } = useStickyActive();
  const { datesPerPage, slotHeight } = useResponsiveGrid();

  const { slotsByDate, dates, columns, timeSlots } = useTimeGridColumns({
    slots,
  });
  // Merged rows for granularity (using shared hook)
  const { mergedTimeRows } = useMergedTimeRows({ timeSlots, granularity });

  // Split the dates into pages (using shared hook)
  const { paginatedDates, currentPage, setCurrentPage } = usePaginatedDates({
    dates,
    datesPerPage,
  });

  const { datesSlideRef, cellsSlideRef, slideToPage } = usePageSlide({
    currentPage,
    setCurrentPage,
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

  const slotIdsOfCell = useCallback(
    (slotIndices: number[], dateKey: string) =>
      slotIndices.flatMap((index) => slotsByDate[dateKey]?.[index]?.id ?? []),
    [slotsByDate],
  );

  const countByCell = useMemo(() => {
    const counts = new Map<string, number>();
    for (const dateKey of paginatedDates) {
      mergedTimeRows.forEach((row, rowIndex) => {
        counts.set(
          `${dateKey}::${rowIndex}`,
          getCount(slotIdsOfCell(row.slotIndices, dateKey), mode),
        );
      });
    }
    return counts;
  }, [paginatedDates, mergedTimeRows, slotIdsOfCell, getCount, mode]);

  const getCellConfirmationState = useCallback(
    (slotIndices: number[], dateKey: string) =>
      getConfirmationState(slotIdsOfCell(slotIndices, dateKey)),
    [getConfirmationState, slotIdsOfCell],
  );

  const peekColumn = columns[(currentPage + 1) * datesPerPage];
  const showNextPage = () => slideToPage(currentPage + 1);

  // Get selected cell boundaries for border rendering
  const getSelectedCellBoundaries = useCallback(
    (
      rowIndex: number,
      dateIndex: number,
      slotIndices: number[],
      dateKey: string,
      targetState: ConfirmationState,
    ): {
      isTop: boolean;
      isBottom: boolean;
      isLeft: boolean;
      isRight: boolean;
    } => {
      if (targetState === "none") {
        return { isTop: false, isBottom: false, isLeft: false, isRight: false };
      }

      if (getCellConfirmationState(slotIndices, dateKey) !== targetState) {
        return { isTop: false, isBottom: false, isLeft: false, isRight: false };
      }

      // Check adjacent cells
      const checkAdjacentSelected = (rIdx: number, dIdx: number): boolean => {
        const adjDateKey = paginatedDates[dIdx];
        const adjRow = mergedTimeRows[rIdx];
        if (!adjDateKey || !adjRow) return false;
        return (
          getCellConfirmationState(adjRow.slotIndices, adjDateKey) ===
          targetState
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
    [getCellConfirmationState, paginatedDates, mergedTimeRows, gapBefore],
  );

  const handleRangeSelect = useCallback(
    (range: SelectionRange) =>
      onSelect({
        slotIds: slotIdsOfCell(range.slotIndices, range.column.key),
        dateLabels: selectionDateLabels([range.column.axis], locale),
        timeLabel: formatMinuteRange(range.startMinute, range.endMinute),
      }),
    [onSelect, slotIdsOfCell, locale],
  );

  const {
    isDragging,
    isInDrag,
    handleCellClick,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
  } = useResultsRangeSelection({
    gridRef: cellsRef,
    mergedTimeRows,
    paginatedColumns,
    onRangeSelect: handleRangeSelect,
  });
  const isSelecting = (rowIndex: number, dateIndex: number) =>
    demoCells
      ? demoCells.has(timeCellKey(rowIndex, dateIndex))
      : isInDrag(rowIndex, dateIndex);
  const firstTimeLabel =
    mergedTimeRows.length > 0
      ? formatMinutesToTime(mergedTimeRows[0].startMinute)
      : undefined;

  return (
    <div className="space-y-0">
      <div ref={sentinelRef} className="h-px" aria-hidden />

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
              onPageChange={slideToPage}
            />
          </div>
          {toolsMenu}
        </div>

        <div ref={datesRef}>
          <DateHeader
            slideAreaRef={datesSlideRef}
            columns={paginatedColumns}
            peekColumn={peekColumn}
            onPeekClick={showNextPage}
            selectable={false}
            firstTimeLabel={firstTimeLabel}
            isStickyActive={isStickyActive}
          />
        </div>
      </div>

      {/* Grid */}
      <div
        ref={cellsRef}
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
              ref={cellsSlideRef}
              data-grid="slots"
              className="relative flex-1 border border-gray-200 dark:border-zinc-700 overflow-hidden"
            >
              <PageWithPeek
                columnCount={paginatedColumns.length}
                peek={
                  peekColumn &&
                  mergedTimeRows.map((row, rowIndex) => {
                    const slotIds = slotIdsOfCell(
                      row.slotIndices,
                      peekColumn.key,
                    );
                    return (
                      <ResultsPeekCell
                        key={rowIndex}
                        count={getCount(slotIds, mode)}
                        maxCount={maxCount}
                        mode={mode}
                        isMissingRequired={isMissingRequired(slotIds)}
                        confirmationState={getConfirmationState(slotIds)}
                      />
                    );
                  })
                }
                onPeekClick={showNextPage}
              >
                {/* Only the cells take over swipes, so the peek still scrolls the page. */}
                <div className="touch-none">
                  {mergedTimeRows.map((row, rowIndex) => (
                    <div key={rowIndex} className="flex">
                      {paginatedColumns.map((column, dateIndex) => {
                        const dateKey = column.key;
                        const cellCount =
                          countByCell.get(`${dateKey}::${rowIndex}`) ?? 0;
                        const inSelection = isSelecting(rowIndex, dateIndex);
                        const colors = getHeatmapClasses(
                          cellCount,
                          maxCount,
                          mode,
                          !inSelection &&
                            isMissingRequired(
                              slotIdsOfCell(row.slotIndices, dateKey),
                            ),
                        );
                        const hasVotes = cellCount > 0;

                        // Check if this cell is part of selected event times
                        const confirmationState = getCellConfirmationState(
                          row.slotIndices,
                          dateKey,
                        );
                        const selectionStyle =
                          confirmationState === "none"
                            ? null
                            : CONFIRMATION_STYLES[confirmationState];
                        const selectedBoundaries = getSelectedCellBoundaries(
                          rowIndex,
                          dateIndex,
                          row.slotIndices,
                          dateKey,
                          confirmationState,
                        );

                        // Determine border classes for selection rectangle (drag selection)
                        let selectionBorderClasses = "";
                        if (inSelection) {
                          const isTop = !isSelecting(rowIndex - 1, dateIndex);
                          const isBottom = !isSelecting(
                            rowIndex + 1,
                            dateIndex,
                          );

                          const borders = ["border-x-2 border-x-blue-500"];
                          if (isTop)
                            borders.push("border-t-2 border-t-blue-500");
                          if (isBottom)
                            borders.push("border-b-2 border-b-blue-500");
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
                              data-count={cellCount}
                              onClick={() =>
                                handleCellClick(rowIndex, dateIndex)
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
              </PageWithPeek>
              <PeekFade isShown={peekColumn !== undefined} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
