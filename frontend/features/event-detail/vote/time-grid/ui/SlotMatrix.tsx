"use client";

import { Fragment, memo, type Ref } from "react";
import { useTranslations } from "next-intl";
import { PeekCell } from "./PeekCell";
import { TimeSlotCell } from "./TimeSlotCell";
import { AxisGap, PageWithPeek, PeekFade } from "@/components/time-grid/ui";
import type { SlotMatrixCell, SlotMatrixRow } from "../logic/slotMatrixRows";
import { VoteMode } from "@/types/event";

interface SlotMatrixProps {
  rows: SlotMatrixRow[];
  voteMode: VoteMode;
  isDragging: boolean;
  slotHeight: string;
  showGoogleCalendar: boolean;
  onMouseDown: (
    rowIndex: number,
    dateIndex: number,
    e: React.MouseEvent,
  ) => void;
  onMouseEnter: (rowIndex: number, dateIndex: number) => void;
  onTouchStart: (
    rowIndex: number,
    dateIndex: number,
    e: React.TouchEvent,
  ) => void;
  onTouchMove: (e: React.TouchEvent) => void;
  onTouchEnd: () => void;
  onClick: (rowIndex: number, dateIndex: number) => void;
  /** The box that the page of cells slides in. */
  slideAreaRef: Ref<HTMLDivElement>;
  /** The first column of the next page, to show the edge of. */
  peekCells: SlotMatrixCell[];
  onPeekClick: () => void;
}

/**
 * Renders the merged slot grid.
 *
 * Two rules keep TimeSlotCell's memo working, and both are easy to undo by
 * accident:
 *
 * 1. Handlers are passed straight through rather than bound per cell — the cell
 *    binds its own indices internally, so no new closure reaches it here.
 * 2. Only handlers with a stable identity may go to a cell at all. touchmove and
 *    touchend live on this container instead: they are rebuilt on every drag
 *    step, and touch events fire on the element the touch started in and bubble
 *    here anyway.
 */
export const SlotMatrix = memo(function SlotMatrix({
  rows,
  voteMode,
  isDragging,
  slotHeight,
  showGoogleCalendar,
  onMouseDown,
  onMouseEnter,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  onClick,
  slideAreaRef,
  peekCells,
  onPeekClick,
}: SlotMatrixProps) {
  const tJoined = useTranslations("joined");
  // Read once here instead of in every cell.
  const allDayLabel = tJoined("googleCalendar.allDay");

  return (
    <div
      ref={slideAreaRef}
      className="relative flex-1 border border-gray-200 dark:border-zinc-700 rounded-r-lg overflow-hidden"
      style={
        {
          "--slot-height": slotHeight,
        } as React.CSSProperties
      }
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <PageWithPeek
        columnCount={rows[0]?.cells.length ?? 0}
        peek={
          peekCells.length > 0 && (
            <>
              {peekCells.map((cell) => (
                <PeekCell key={cell.key} cell={cell} voteMode={voteMode} />
              ))}
            </>
          )
        }
        onPeekClick={onPeekClick}
      >
        {/* Only the cells take over swipes, so the peek still scrolls the page. */}
        <div className="touch-none">
          {rows.map((row) => (
            <div key={row.rowIndex} className="flex">
              {row.cells.map((cell) => (
                <Fragment key={cell.key}>
                  {cell.gapBefore && <AxisGap />}
                  <TimeSlotCell
                    slot={cell.slot}
                    rowIndex={cell.rowIndex}
                    dateIndex={cell.dateIndex}
                    isSelected={cell.isSelected}
                    isPartiallySelected={cell.isPartiallySelected}
                    change={cell.change}
                    isDragging={isDragging}
                    inRectangle={cell.inRectangle}
                    rectEdgeTop={cell.rectEdgeTop}
                    rectEdgeBottom={cell.rectEdgeBottom}
                    rectEdgeLeft={cell.rectEdgeLeft}
                    rectEdgeRight={cell.rectEdgeRight}
                    voteMode={voteMode}
                    googleCalendarEvents={cell.googleCalendarEvents}
                    eventSpanById={cell.eventSpanById}
                    showGoogleCalendar={showGoogleCalendar}
                    mergedSlotIdsAttr={cell.mergedSlotIdsAttr}
                    allDayLabel={allDayLabel}
                    onMouseDown={onMouseDown}
                    onMouseEnter={onMouseEnter}
                    onTouchStart={onTouchStart}
                    onClick={onClick}
                  />
                </Fragment>
              ))}
            </div>
          ))}
        </div>
      </PageWithPeek>
      <PeekFade isShown={peekCells.length > 0} />
    </div>
  );
});
