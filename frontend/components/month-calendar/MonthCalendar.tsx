"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  type TouchEvent,
} from "react";
import { formatWeekdayLabel } from "@/lib/event/event-time";
import { calendarDayToDate, type CalendarDay } from "@/lib/time";
import { useTap } from "@/lib/ui/useTap";
import { cn } from "@/lib/ui/utils";
import { Z_INDEX } from "@/lib/ui/zIndex";
import type { Weekday } from "@/types/event";
import {
  daysBetween,
  daysOfWeeks,
  focusTarget,
  isWeekGap,
  type MonthSection,
} from "./monthWeeks";
import { useTopSection } from "./useTopSection";

const WEEK_GAP_REM = 0.75;
const HEADING_REM = 2.25;
const SECTION_GAP_REM = 0.75;

interface MonthCalendarProps {
  /** Ascending, without repeating a day; a gap marks weeks left out. */
  sections: MonthSection[];
  /** Fixed, so the height can animate between months. */
  weekHeightRem?: number;
  /** Column order; must match the order the weeks were built with. */
  weekdays: Weekday[];
  locale: string;
  label: string;
  isSelectable: (day: CalendarDay) => boolean;
  /** Omit when picking a day opens something rather than toggling it. */
  isPressed?: (day: CalendarDay) => boolean;
  /** Read out after the date. */
  describeDay?: (day: CalendarDay) => string | undefined;
  /** Days covered by one tap or drag. What that means is up to the caller. */
  onPick: (days: CalendarDay[]) => void;
  /**
   * Act as the finger lifts, for days tapped in quick succession. Turn it off
   * when picking opens an overlay: the click that follows would land on it.
   */
  quickTaps?: boolean;
  /** The side new weeks slide in from; omit for no animation. */
  enterFrom?: "left" | "right";
  /**
   * Shown above the weekdays, with both staying on screen while the weeks
   * scroll. Gets the heading of the first section in view, which replaces the
   * first section's own heading.
   */
  renderToolbar?: (heading: string | undefined) => ReactNode;
  weekdaysRef?: Ref<HTMLDivElement>;
  /** The weeks without the headers, for animating them. */
  weeksRef?: Ref<HTMLDivElement>;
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

export function MonthCalendar({
  sections,
  weekHeightRem = 2.5,
  weekdays,
  locale,
  label,
  isSelectable,
  isPressed,
  describeDay,
  onPick,
  quickTaps = true,
  enterFrom,
  renderToolbar,
  weekdaysRef,
  weeksRef,
  weekdayAction,
  renderDay,
}: MonthCalendarProps) {
  const weeks = sections.flatMap((section) => section.weeks);
  const shownDays = daysOfWeeks(weeks);

  const rootRef = useRef<HTMLDivElement>(null);
  const { headerRef, bodyRef, topSection } = useTopSection();
  const isHeadingShown = (index: number) =>
    Boolean(sections[index].heading) && !(renderToolbar && index === 0);
  // The ref is what gestures read; the state only drives the preview.
  const dragRef = useRef<Drag | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  /** Whether the last gesture covered several days, so was not a tap. */
  const wasDragRef = useRef(false);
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
      wasDragRef.current = true;

      const days = daysBetween(
        shownDays,
        current.from,
        current.to,
        isSelectable,
      );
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
    wasDragRef.current = false;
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

  // A short drag across a cell edge still sends a click, which would land on
  // whatever the drag just opened. This runs after pointerup.
  const handleTouchEnd = (event: TouchEvent) => {
    if (wasDragRef.current && event.cancelable) event.preventDefault();
  };

  const pickDay = (day: CalendarDay) => {
    if (!isSelectable(day)) return;
    setFocusedDay(day);
    onPick([day]);
  };
  const tapDay = useTap(pickDay);
  const tapWeekday = useTap((weekday: Weekday) =>
    weekdayAction?.onPick(weekday),
  );

  const handleKeyDown = (event: KeyboardEvent) => {
    const day = dayOfElement(event.target as Element);
    const next = day && focusTarget(shownDays, day, event.key, isSelectable);
    if (!next) return;
    event.preventDefault();
    setFocusedDay(next);
    rootRef.current
      ?.querySelector<HTMLElement>(`[data-day="${next}"]`)
      ?.focus();
  };

  const draggedDays = new Set(
    drag && drag.from !== drag.to
      ? daysBetween(shownDays, drag.from, drag.to, isSelectable)
      : [],
  );
  const selectableDays = shownDays.filter(isSelectable);
  // One tab stop for the whole grid; arrow keys move inside it.
  const tabStop =
    selectableDays.find((day) => day === focusedDay) ??
    selectableDays.find((day) => isPressed?.(day)) ??
    selectableDays[0];

  const heightRem = sections.reduce(
    (total, section, index) =>
      total +
      (index > 0 ? SECTION_GAP_REM : 0) +
      (isHeadingShown(index) ? HEADING_REM : 0) +
      section.weeks.length * weekHeightRem +
      section.weeks.filter((_, week) => isWeekGap(section.weeks, week)).length *
        WEEK_GAP_REM,
    0,
  );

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
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={headerRef}
        role="presentation"
        className={cn(
          renderToolbar && [
            "sticky top-0 mb-1 border-b border-gray-200 bg-white dark:border-zinc-700 dark:bg-zinc-900",
            Z_INDEX.GRID_BASE,
          ],
        )}
      >
        {renderToolbar?.((sections[topSection] ?? sections[0])?.heading)}
        <div ref={weekdaysRef} role="row" className="grid grid-cols-7">
          {weekdays.map((weekday, column) => {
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
                    disabled={
                      !weeks.some((week) => {
                        const day = week[column];
                        return day !== null && isSelectable(day);
                      })
                    }
                    {...tapWeekday(weekday)}
                    className="h-9 w-full rounded-md disabled:pointer-events-none disabled:opacity-40 hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
      </div>

      <div
        ref={weeksRef}
        role="presentation"
        className="overflow-hidden transition-[height] duration-200 ease-out motion-reduce:transition-none"
        style={{ height: `${heightRem}rem` }}
      >
        <div
          ref={bodyRef}
          // Remounting on a new first day restarts the animation.
          key={shownDays[0]}
          role="presentation"
          className={cn(
            enterFrom &&
              "animate-in fade-in duration-200 ease-out motion-reduce:animate-none",
            enterFrom === "left" && "slide-in-from-left-6",
            enterFrom === "right" && "slide-in-from-right-6",
          )}
        >
          {sections.map((section, sectionIndex) => (
            <div
              key={sectionIndex}
              role="rowgroup"
              aria-label={section.heading}
              style={{
                marginTop:
                  sectionIndex > 0 ? `${SECTION_GAP_REM}rem` : undefined,
              }}
            >
              {isHeadingShown(sectionIndex) && (
                <div
                  aria-hidden="true"
                  className="flex items-center px-1 text-sm font-medium"
                  style={{ height: `${HEADING_REM}rem` }}
                >
                  {section.heading}
                </div>
              )}
              {section.weeks.map((week, weekIndex) => (
                <div
                  key={weekIndex}
                  role="row"
                  className="grid grid-cols-7"
                  style={{
                    height: `${weekHeightRem}rem`,
                    marginTop: isWeekGap(section.weeks, weekIndex)
                      ? `${WEEK_GAP_REM}rem`
                      : undefined,
                  }}
                >
                  {week.map((day, column) => {
                    if (!day) return <div key={column} role="gridcell" />;
                    const selectable = isSelectable(day);
                    const description = describeDay?.(day);
                    const date = fullDate.format(calendarDayToDate(day));
                    return (
                      <div key={day} role="gridcell" className="min-h-0 p-0.5">
                        <button
                          type="button"
                          data-day={day}
                          tabIndex={day === tabStop ? 0 : -1}
                          aria-label={
                            description ? `${date}, ${description}` : date
                          }
                          aria-pressed={isPressed?.(day)}
                          aria-disabled={!selectable}
                          {...(quickTaps
                            ? tapDay(day)
                            : { onClick: () => pickDay(day) })}
                          className={cn(
                            "size-full rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            selectable ? "cursor-pointer" : "cursor-default",
                            // Keeps a focused day clear of the sticky header.
                            renderToolbar && "scroll-mt-36",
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
          ))}
        </div>
      </div>
    </div>
  );
}
