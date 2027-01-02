"use client";

import { useLocale, useTranslations } from "next-intl";
import type { EventSlotUnit } from "@/types/event";
import type { Attendance } from "../../logic/attendance";
import { availableRangeLabels } from "../../logic/availableRangeLabels";
import { AttendeeAvatar } from "../AttendeeAvatar";
import { TimelineRow, TimelineRuns } from "./TimelineRow";

interface PartialAttendeesProps {
  slotUnit: EventSlotUnit;
  attendance: Attendance;
}

/** People who can only make part of the selection, and which part. */
export function PartialAttendees({
  slotUnit,
  attendance: { runs, partial },
}: PartialAttendeesProps) {
  const t = useTranslations("joined.attendance");
  const locale = useLocale();

  return (
    <section>
      <h4 className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
        {t("partlyUnavailable")} {partial.length}
      </h4>
      <ul className="space-y-2">
        {partial.map(({ participant, availableRatio, stretchesByRun }) => (
          <li key={participant.userId}>
            <TimelineRow
              label={
                <span className="flex items-center gap-2">
                  <AttendeeAvatar
                    participant={participant}
                    availableRatio={availableRatio}
                  />
                  <span
                    title={participant.displayName}
                    className="truncate text-sm text-zinc-900 dark:text-zinc-100"
                  >
                    {participant.displayName}
                  </span>
                </span>
              }
            >
              <div
                role="img"
                aria-label={t("availableAt", {
                  ranges: availableRangeLabels({
                    runs,
                    stretchesByRun,
                    slotUnit,
                    locale,
                  }).join(t("rangeSeparator")),
                })}
              >
                <TimelineRuns runs={runs}>
                  {(index) => (
                    <div className="flex h-4 overflow-hidden rounded">
                      {stretchesByRun[index].map(
                        ({ start, length, isAvailable }) => (
                          <div
                            key={start}
                            className={
                              isAvailable
                                ? "bg-emerald-500 dark:bg-emerald-600"
                                : "bg-[#ffe4e6] dark:bg-[#9f123959]"
                            }
                            style={{ flex: `${length} 1 0%` }}
                          />
                        ),
                      )}
                    </div>
                  )}
                </TimelineRuns>
              </div>
            </TimelineRow>
          </li>
        ))}
      </ul>
    </section>
  );
}
