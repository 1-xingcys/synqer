"use client";

import { Fragment, type Ref } from "react";
import { useLocale } from "next-intl";
import { isAxisGap } from "@/lib/event/axisSpan";
import { AxisGap } from "./AxisGap";
import { PageWithPeek, PeekFade } from "./PageWithPeek";
import { GridAxisColumn } from "../types";
import { formatAxisHeader } from "../axisLabels";

interface DateHeaderProps {
  columns: GridAxisColumn[];
  isDayFullySelected?: (columnKey: string) => boolean;
  onSelectDay?: (columnKey: string) => void;
  firstTimeLabel?: string;
  isStickyActive?: boolean;
  selectable?: boolean;
  /** The box that the page of dates slides in. */
  slideAreaRef?: Ref<HTMLDivElement>;
  /** The first column of the next page, to show the edge of. */
  peekColumn?: GridAxisColumn;
  onPeekClick?: () => void;
}

export function DateHeader({
  columns,
  isDayFullySelected,
  onSelectDay,
  firstTimeLabel,
  isStickyActive = false,
  selectable = true,
  slideAreaRef,
  peekColumn,
  onPeekClick,
}: DateHeaderProps) {
  const locale = useLocale();
  const showBottomGridLine = isStickyActive;

  return (
    <div className="relative flex">
      {/* Time column header - matches time column width */}
      <div className="w-9 sm:w-14 shrink-0 relative">
        {!isStickyActive && (
          <span className="absolute -bottom-1 left-0 right-1 text-[10px] sm:text-xs font-medium text-gray-500 dark:text-zinc-400 text-right leading-none">
            {firstTimeLabel}
          </span>
        )}
      </div>
      {/* Date columns */}
      <div ref={slideAreaRef} className="relative flex-1 min-w-0">
        <PageWithPeek
          columnCount={columns.length}
          peek={
            peekColumn && (
              <div className="p-1 sm:p-2 text-center">
                <ColumnLabel
                  column={peekColumn}
                  locale={locale}
                  isFullySelected={
                    isDayFullySelected?.(peekColumn.key) ?? false
                  }
                />
              </div>
            )
          }
          onPeekClick={onPeekClick}
        >
          <div className="flex">
            {columns.map((column, index) => {
              const isFullySelected = isDayFullySelected?.(column.key) ?? false;

              const previous = columns[index - 1];
              const gap = previous && isAxisGap(previous.axis, column.axis) && (
                <AxisGap />
              );

              const content = (
                <ColumnLabel
                  column={column}
                  locale={locale}
                  isFullySelected={isFullySelected}
                />
              );

              if (!selectable) {
                return (
                  <Fragment key={column.key}>
                    {gap}
                    <div className="flex-1 min-w-0 p-1 sm:p-2 text-center rounded-t-lg mx-px sm:mx-0.5">
                      {content}
                    </div>
                  </Fragment>
                );
              }

              return (
                <Fragment key={column.key}>
                  {gap}
                  <button
                    onClick={() => onSelectDay?.(column.key)}
                    className={`flex-1 min-w-0 p-1 sm:p-2 text-center cursor-pointer transition-all rounded-t-lg mx-px sm:mx-0.5 ${
                      isFullySelected
                        ? "bg-blue-100 dark:bg-blue-900/30"
                        : "hover:bg-gray-100 dark:hover:bg-zinc-800"
                    }`}
                  >
                    {content}
                  </button>
                </Fragment>
              );
            })}
          </div>
        </PageWithPeek>
        <PeekFade isShown={peekColumn !== undefined} />
      </div>

      {showBottomGridLine && (
        <div className="pointer-events-none absolute bottom-0 left-9 sm:left-14 right-0 border-b border-gray-200 dark:border-zinc-700" />
      )}
    </div>
  );
}

interface ColumnLabelProps {
  column: GridAxisColumn;
  locale: string;
  isFullySelected: boolean;
}

function ColumnLabel({ column, locale, isFullySelected }: ColumnLabelProps) {
  const { weekday, day, month } = formatAxisHeader(column, locale);

  return (
    <>
      <div className="text-[10px] sm:text-xs text-gray-500 dark:text-zinc-400 font-medium">
        {weekday}
      </div>
      {typeof day === "number" ? (
        <>
          <div
            className={`text-sm sm:text-lg font-bold ${
              isFullySelected
                ? "text-blue-600 dark:text-blue-400"
                : "text-gray-900 dark:text-zinc-100"
            }`}
          >
            {day}
          </div>
          <div className="text-[10px] sm:text-xs text-gray-400 dark:text-zinc-500">
            {month}
          </div>
        </>
      ) : null}
    </>
  );
}
