"use client";

import { useLocale, useTranslations } from "next-intl";
import { Loader2, X } from "lucide-react";
import { formatLocalizedRangeLabel } from "@/lib/event/event-time";
import { cn } from "@/lib/ui/utils";
import { listNotFullyAvailable, type Attendance } from "../../logic/attendance";
import { AttendeeAvatar } from "../../ui/AttendeeAvatar";
import type { SelectedTimeRange } from "../types";

/** As many as fit beside the count on a phone. */
const MAX_AVATARS = 5;

interface EventTimeRowProps {
  range: SelectedTimeRange;
  attendance: Attendance;
  onOpen: () => void;
  onRemove: () => void;
  isRemoving: boolean;
  isRemoveDisabled: boolean;
}

/** One event time, with whoever cannot make all of it. */
export function EventTimeRow({
  range,
  attendance,
  onOpen,
  onRemove,
  isRemoving,
  isRemoveDisabled,
}: EventTimeRowProps) {
  const locale = useLocale();
  const t = useTranslations();
  const slotCount = range.slotIds.length;
  const people = listNotFullyAvailable(attendance);
  const hiddenCount = people.length - MAX_AVATARS;
  const groups = [
    [t("joined.attendance.partlyUnavailable"), attendance.partial.length],
    [
      t("joined.attendance.unavailable", { slotCount }),
      attendance.unavailable.length,
    ],
    [t("joined.results.notVoted"), attendance.notVoted.length],
  ] as const;

  return (
    <div
      className={cn(
        "flex items-start rounded-lg border",
        range.isToBeRemoved
          ? "border-dashed bg-rose-100 dark:bg-rose-900/15 border-rose-300 dark:border-rose-800"
          : range.isStaged
            ? "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800"
            : "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        className="min-w-0 flex-1 rounded-lg px-3 py-2.5 text-left"
      >
        <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {formatLocalizedRangeLabel({ ...range, ...range.axis }, locale)}
        </span>
        <span className="mt-1 flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
          <span>
            <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              {attendance.available.length}
            </span>
            /{attendance.total}{" "}
            {t("joined.attendance.available", { slotCount })}
          </span>
          {people.length > 0 && (
            <span className="flex items-center gap-1" aria-hidden>
              {people
                .slice(0, MAX_AVATARS)
                .map(({ participant, availableRatio }) => (
                  <AttendeeAvatar
                    key={participant.userId}
                    participant={participant}
                    availableRatio={availableRatio}
                    size="sm"
                  />
                ))}
              {hiddenCount > 0 && <span>+{hiddenCount}</span>}
            </span>
          )}
          <span className="sr-only">
            {groups
              .filter(([, count]) => count > 0)
              .map(([label, count]) => `${label} ${count}`)
              .join(t("joined.attendance.rangeSeparator"))}
          </span>
        </span>
      </button>

      {!range.isToBeRemoved && (
        <button
          type="button"
          onClick={onRemove}
          disabled={isRemoveDisabled}
          className="m-2 p-1 rounded text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
          title={t("hosted.eventTimeSelector.remove")}
        >
          {isRemoving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <X className="w-4 h-4" />
          )}
        </button>
      )}
    </div>
  );
}
