"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { MonthCalendar } from "@/components/month-calendar";
import type { AxisSpan } from "@/lib/event/axisSpan";
import { SUNDAY_FIRST_WEEKDAYS } from "@/lib/event/event-time";
import { calendarDayParts, type CalendarDay } from "@/lib/time";
import { cn } from "@/lib/ui/utils";
import {
  buildDayCalendar,
  slotIdsOfDays,
} from "@/features/event-detail/dayCalendar";
import { getHeatmapClasses } from "./ui/HeatMapLegend";
import { selectionDateLabels } from "./logic/selectionDateLabels";
import { CONFIRMATION_STYLES } from "./ui/confirmationStyles";
import type { ResultsLayoutProps } from "./types";

/** Results of an all-day event: one heatmap cell per candidate day. */
export function ResultsCalendar({
  slots,
  mode,
  maxCount,
  getCount,
  isMissingRequired,
  getConfirmationState,
  onSelect,
  toolsMenu,
  datesRef,
  cellsRef,
  demoCells,
}: ResultsLayoutProps) {
  const locale = useLocale();
  const t = useTranslations("joined");
  const calendar = useMemo(
    () => buildDayCalendar(slots, locale),
    [slots, locale],
  );
  const { slotIdByDay } = calendar;

  const selectDays = (days: CalendarDay[]) => {
    const spans: AxisSpan[] = days.map((day) => ({
      axisType: "DATE",
      startDay: day,
      endDay: day,
    }));
    onSelect({
      slotIds: slotIdsOfDays(calendar, days),
      dateLabels: selectionDateLabels(spans, locale),
    });
  };

  return (
    <MonthCalendar
      weekdaysRef={datesRef}
      weeksRef={cellsRef}
      sections={calendar.sections}
      weekHeightRem={3.5}
      weekdays={SUNDAY_FIRST_WEEKDAYS}
      locale={locale}
      label={calendar.label}
      renderToolbar={(month) => (
        <div className="flex items-center justify-between gap-2 py-2">
          <span className="px-1 text-sm font-medium">{month}</span>
          {toolsMenu}
        </div>
      )}
      isSelectable={(day) => slotIdByDay.has(day)}
      describeDay={(day) => {
        const slotId = slotIdByDay.get(day);
        if (!slotId) return undefined;
        const label =
          mode === "available"
            ? t("results.availableParticipants")
            : t("results.unavailableParticipants");
        return [
          `${label} ${getCount([slotId], mode)}`,
          ...(isMissingRequired([slotId])
            ? [t("results.missingRequired")]
            : []),
        ].join(", ");
      }}
      onPick={selectDays}
      quickTaps={false}
      renderDay={(day, { inDrag: isInDrag, selectable }) => {
        const slotId = slotIdByDay.get(day);
        if (!selectable || !slotId) {
          return (
            <span className="flex size-full justify-start p-1 text-xs text-muted-foreground opacity-40">
              {calendarDayParts(day).day}
            </span>
          );
        }

        const inDrag = demoCells ? demoCells.has(day) : isInDrag;
        const count = getCount([slotId], mode);
        const heat = getHeatmapClasses(
          count,
          maxCount,
          mode,
          isMissingRequired([slotId]),
        );
        const state = getConfirmationState([slotId]);
        const highlight =
          state === "none" || inDrag ? null : CONFIRMATION_STYLES[state];
        const text = inDrag
          ? "text-blue-700 dark:text-blue-300"
          : (highlight?.text ?? heat.text);
        return (
          <span
            data-result-day={day}
            data-count={count}
            className={cn(
              "relative flex size-full items-center justify-center overflow-hidden rounded-md hover:ring-2 hover:ring-blue-400 dark:hover:ring-blue-500",
              inDrag ? "bg-blue-200 dark:bg-blue-800/50" : heat.bg,
              highlight
                ? ["border-2", highlight.border]
                : "border border-gray-200 dark:border-zinc-700",
              highlight?.borderStyle,
              text,
            )}
          >
            {highlight && (
              <span className={cn("absolute inset-0", highlight.fill)} />
            )}
            <span className="absolute left-1 top-0.5 text-xs">
              {calendarDayParts(day).day}
            </span>
            {count > 0 && (
              <span className="relative pt-2 text-sm font-semibold">
                {count}
              </span>
            )}
          </span>
        );
      }}
    />
  );
}
