"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  MonthGrid,
  addMonths,
  buildMonthWeeks,
  startOfMonth,
  weekdayOf,
} from "@/features/month-grid";
import {
  calendarDayParts,
  calendarDayToDate,
  type CalendarDay,
} from "@/lib/time";
import { cn } from "@/lib/ui/utils";
import type { Weekday } from "@/types/event";
import { toggleAllDates, toggleDates } from "./candidateDates";

const WEEKDAYS: Weekday[] = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

interface CandidateDateCalendarProps {
  dates: CalendarDay[];
  today: CalendarDay;
  onChange: (update: (dates: CalendarDay[]) => CalendarDay[]) => void;
}

export function CandidateDateCalendar({
  dates,
  today,
  onChange,
}: CandidateDateCalendarProps) {
  const t = useTranslations("createEvent.configuration");
  const locale = useLocale();
  const [month, setMonth] = useState(() => startOfMonth(dates[0] ?? today));

  const [enterFrom, setEnterFrom] = useState<"left" | "right">();

  const turnMonth = (count: 1 | -1) => {
    setMonth(addMonths(month, count));
    setEnterFrom(count > 0 ? "right" : "left");
  };

  const weeks = buildMonthWeeks(month, WEEKDAYS);
  const selected = new Set(dates);
  // A chosen day can fall into the past when the time zone changes; keep it
  // selectable so it can still be removed.
  const isSelectable = (day: CalendarDay) => day >= today || selected.has(day);
  const firstMonth = startOfMonth(
    dates.length > 0 && dates[0] < today ? dates[0] : today,
  );

  const isInMonth = (day: CalendarDay) => startOfMonth(day) === month;

  const pickWeekday = (weekday: Weekday) => {
    const days = weeks
      .flat()
      .filter(
        (day) =>
          isInMonth(day) && isSelectable(day) && weekdayOf(day) === weekday,
      );
    onChange((current) => toggleAllDates(current, days));
  };

  const monthLabel = new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(calendarDayToDate(month));

  return (
    <div className="rounded-md border border-input p-2 sm:p-3">
      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t("previousMonth")}
          disabled={month <= firstMonth}
          onClick={() => turnMonth(-1)}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <span className="text-sm font-medium" aria-live="polite">
          {monthLabel}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t("nextMonth")}
          onClick={() => turnMonth(1)}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>

      <MonthGrid
        weeks={weeks}
        weekdays={WEEKDAYS}
        enterFrom={enterFrom}
        locale={locale}
        label={`${t("candidateDates")} ${monthLabel}`}
        isSelectable={isSelectable}
        isPressed={(day) => selected.has(day)}
        onPick={(days) => onChange((current) => toggleDates(current, days))}
        weekdayAction={{
          label: (weekday) => t("toggleWeekdayInMonth", { weekday }),
          onPick: pickWeekday,
        }}
        renderDay={(day, { inDrag, selectable }) => {
          // A drag flips every day it covers, so preview the flipped state.
          const isOn = selected.has(day) !== inDrag;
          return (
            <span
              className={cn(
                "flex size-full items-center justify-center rounded-md text-sm transition-colors duration-75",
                isOn && "bg-primary text-primary-foreground",
                !isOn && selectable && "hover:bg-accent",
                !isOn && day === today && "font-semibold ring-1 ring-border",
                !isOn && !isInMonth(day) && "text-muted-foreground",
                !selectable && "text-muted-foreground opacity-40",
              )}
            >
              {calendarDayParts(day).day}
            </span>
          );
        }}
      />
    </div>
  );
}
