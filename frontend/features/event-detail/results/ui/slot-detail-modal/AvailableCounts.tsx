"use client";

import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/ui/utils";
import type { EventSlotUnit } from "@/types/event";
import type { Attendance } from "../../logic/attendance";
import { buildAxisTicks } from "../../logic/axisTicks";
import { TimelineRow, TimelineRuns } from "./TimelineRow";

/** Below this part of the width a count no longer fits. */
const MIN_COUNT_WIDTH = 0.07;

interface AvailableCountsProps {
  slotUnit: EventSlotUnit;
  attendance: Attendance;
}

/** How many people can make each part of the selection. */
export function AvailableCounts({
  slotUnit,
  attendance: { runs, countsByRun },
}: AvailableCountsProps) {
  const t = useTranslations("joined.attendance");
  const locale = useLocale();
  const slotCount = runs.flat().length;
  const ticks = buildAxisTicks({ runs, countsByRun, slotUnit, locale });

  return (
    <div className="space-y-2">
      <TimelineRow label={null}>
        <TimelineRuns runs={runs}>
          {(index) => (
            <div className="relative h-4 text-[11px] text-zinc-500 dark:text-zinc-400">
              {ticks[index].map(({ position, label }) => (
                <span
                  key={position}
                  className={cn(
                    "absolute whitespace-nowrap tabular-nums",
                    position === 0
                      ? "left-0"
                      : position === runs[index].length
                        ? "right-0"
                        : "-translate-x-1/2",
                  )}
                  style={
                    position === 0 || position === runs[index].length
                      ? undefined
                      : { left: `${(position / runs[index].length) * 100}%` }
                  }
                >
                  {label}
                </span>
              ))}
            </div>
          )}
        </TimelineRuns>
      </TimelineRow>

      <TimelineRow
        label={
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {t("availableCount")}
          </span>
        }
      >
        <TimelineRuns runs={runs}>
          {(index) => (
            <div className="flex">
              {countsByRun[index].map(({ start, length, count, isBest }) => (
                <div
                  key={start}
                  className="min-w-0 px-px"
                  style={{ flex: `${length} 1 0%` }}
                >
                  <div
                    className={cn(
                      "h-6 overflow-hidden rounded text-center text-xs leading-6",
                      isBest
                        ? "bg-emerald-100 font-semibold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                        : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400",
                    )}
                  >
                    {length / slotCount >= MIN_COUNT_WIDTH && count}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TimelineRuns>
      </TimelineRow>
    </div>
  );
}
