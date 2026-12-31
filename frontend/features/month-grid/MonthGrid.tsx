"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { formatWeekdayLabel } from "@/lib/event/event-time";
import { calendarDayToDate, type CalendarDay } from "@/lib/time";
import { useTap } from "@/lib/ui/useTap";
import { cn } from "@/lib/ui/utils";
import type { Weekday } from "@/types/event";
import { daysBetween, focusTarget, type MonthWeek } from "./monthGridModel";

/** Matches the h-10 cells, so the height can animate between months. */
const WEEK_HEIGHT_REM = 2.5;

interface MonthGridProps {
  weeks: MonthWeek[];
  /** Column order; must match the order `weeks` was built with. */
  weekdays: Weekday[];
  locale: string;
  label: string;
  isSelectable: (day: CalendarDay) => boolean;
  isPressed: (day: CalendarDay) => boolean;
  /** Days covered by one tap or drag. What that means is up to the caller. */
  onPick: (days: CalendarDay[]) => void;
  /** The side new weeks slide in from; omit for no animation. */
  enterFrom?: "left" | "right";
  /** Makes the weekday headers clickable. */
  weekdayAction?: {
    label: (weekdayName: string) => string;
    onPick: (weekday: Weekday) => void;
  };
  renderDay: (
    day: CalendarDay,
    state: { inDrag: boolean; selectable: boolean },
  ) => ReactNode;
}

interface Drag {
  from: CalendarDay;
  to: CalendarDay;
}

function dayOfElement(element: Element | null): CalendarDay | null {
  const cell = element?.closest("[data-day]");
  return (cell?.getAttribute("data-day") as CalendarDay | undefined) ?? null;
}

export function MonthGrid({
  weeks,
  weekdays,
  locale,
  label,
  isSelectable,
  isPressed,
  onPick,
  enterFrom,
  weekdayAction,
  renderDay,
}: MonthGridProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  // The ref is what gestures read; the state only drives the preview.
  const dragRef = useRef<Drag | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [focusedDay, setFocusedDay] = useState<CalendarDay | null>(null);

  const updateDrag = (next: Drag | null) => {
    dragRef.current = next;
    setDrag(next);
  };

  const finishDragRef = useRef<() => void>(() => {});
  useEffect(() => {
    finishDragRef.current = () => {
      const current = dragRef.current;
      updateDrag(null);
      // A gesture that stays on one day is left to the tap handler.
      if (!current || current.from === current.to) return;

      const days = daysBetween(weeks, current.from, current.to, isSelectable);
      if (days.length > 0) onPick(days);
    };
  });

  // The pointer can be released outside the grid.
  useEffect(() => {
    const finish = () => finishDragRef.current();
    // Fired when the browser takes the gesture over to scroll the page.
    const cancel = () => updateDrag(null);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", cancel);
    };
  }, []);

  const handlePointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return;
    const day = dayOfElement(event.target as Element);
    if (day) updateDrag({ from: day, to: day });
  };

  const handlePointerMove = (event: PointerEvent) => {
    const current = dragRef.current;
    if (!current || !event.isPrimary) return;
    // Touch pointers stay captured by the first cell, so look the day up.
    const element = document.elementFromPoint(event.clientX, event.clientY);
    if (!rootRef.current?.contains(element)) return;
    const day = dayOfElement(element);
    if (day && day !== current.to) updateDrag({ from: current.from, to: day });
  };

  const tapDay = useTap((day: CalendarDay) => {
    if (!isSelectable(day)) return;
    setFocusedDay(day);
    onPick([day]);
  });
  const tapWeekday = useTap((weekday: Weekday) =>
    weekdayAction?.onPick(weekday),
  );

  const handleKeyDown = (event: KeyboardEvent) => {
    const day = dayOfElement(event.target as Element);
    const next = day && focusTarget(weeks, day, event.key, isSelectable);
    if (!next) return;
    event.preventDefault();
    setFocusedDay(next);
    rootRef.current
      ?.querySelector<HTMLElement>(`[data-day="${next}"]`)
      ?.focus();
  };

  const draggedDays = new Set(
    drag && drag.from !== drag.to
      ? daysBetween(weeks, drag.from, drag.to, isSelectable)
      : [],
  );
  const selectableDays = weeks.flat().filter(isSelectable);
  // One tab stop for the whole grid; arrow keys move inside it.
  const tabStop =
    selectableDays.find((day) => day === focusedDay) ??
    selectableDays.find(isPressed) ??
    selectableDays[0];

  const fullDate = new Intl.DateTimeFormat(locale, {
    dateStyle: "full",
    timeZone: "UTC",
  });

  return (
    <div
      ref={rootRef}
      role="grid"
      aria-label={label}
      className="touch-pan-y select-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
    >
      <div role="row" className="grid grid-cols-7">
        {weekdays.map((weekday) => {
          const name = formatWeekdayLabel(weekday, locale, "long");
          const shortName = formatWeekdayLabel(
            weekday,
            locale,
            locale.startsWith("zh") ? "narrow" : "short",
          );
          return (
            <div
              key={weekday}
              role="columnheader"
              aria-label={name}
              className="text-center text-xs text-muted-foreground"
            >
              {weekdayAction ? (
                <button
                  type="button"
                  aria-label={weekdayAction.label(name)}
                  {...tapWeekday(weekday)}
                  className="h-9 w-full rounded-md hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {shortName}
                </button>
              ) : (
                <span className="flex h-9 items-center justify-center">
                  {shortName}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div
        role="presentation"
        className="overflow-hidden transition-[height] duration-200 ease-out motion-reduce:transition-none"
        style={{ height: `${weeks.length * WEEK_HEIGHT_REM}rem` }}
      >
        <div
          // Remounting on a new first day restarts the animation.
          key={weeks[0]?.[0]}
          role="rowgroup"
          className={cn(
            enterFrom &&
              "animate-in fade-in duration-200 ease-out motion-reduce:animate-none",
            enterFrom === "left" && "slide-in-from-left-6",
            enterFrom === "right" && "slide-in-from-right-6",
          )}
        >
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} role="row" className="grid grid-cols-7">
              {week.map((day) => {
                const selectable = isSelectable(day);
                return (
                  <div key={day} role="gridcell" className="h-10 p-0.5">
                    <button
                      type="button"
                      data-day={day}
                      tabIndex={day === tabStop ? 0 : -1}
                      aria-label={fullDate.format(calendarDayToDate(day))}
                      aria-pressed={isPressed(day)}
                      aria-disabled={!selectable}
                      {...tapDay(day)}
                      className={cn(
                        "size-full rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selectable ? "cursor-pointer" : "cursor-default",
                      )}
                    >
                      {renderDay(day, {
                        inDrag: draggedDays.has(day),
                        selectable,
                      })}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
