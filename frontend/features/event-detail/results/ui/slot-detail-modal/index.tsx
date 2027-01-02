"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { BottomSheet } from "@/components/ui/Dialog";
import type { EventSlotUnit } from "@/types/event";
import type { Attendance } from "../../logic/attendance";
import type { ResultsSelection } from "../../types";
import { AttendeeGroup } from "./AttendeeGroup";
import { AvailableCounts } from "./AvailableCounts";
import { PartialAttendees } from "./PartialAttendees";

interface SlotDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  selection: ResultsSelection;
  slotUnit: EventSlotUnit;
  attendance: Attendance;
  requiredParticipants?: ReadonlySet<string>;
  /** What can be done with the selection. Closing the sheet by default. */
  footer?: ReactNode;
}

/** Who can make a selection, and when the rest of them can. */
export function SlotDetailModal({
  isOpen,
  onClose,
  selection,
  slotUnit,
  attendance,
  requiredParticipants,
  footer,
}: SlotDetailModalProps) {
  const t = useTranslations("joined");
  const { total, available, partial, unavailable, notVoted } = attendance;
  const slotCount = selection.slotIds.length;
  const missingRequired = [
    ...partial.map(({ participant }) => participant),
    ...unavailable,
  ].filter(({ userId }) => requiredParticipants?.has(userId));

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} className="border-gray-200">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-gray-100 dark:border-zinc-800 bg-linear-to-r from-gray-50 to-transparent dark:from-zinc-800/50 dark:to-transparent">
        <div className="min-w-0">
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
            {/* Long selections wrap between runs of days, not inside a date. */}
            {selection.dateLabels.map((label, index) => (
              <span key={label} className="inline-block whitespace-pre">
                {label}
                {index < selection.dateLabels.length - 1 &&
                  t("attendance.listSeparator")}
              </span>
            ))}
          </h3>
          {selection.timeLabel && (
            <p className="text-sm text-gray-500 dark:text-zinc-400 font-mono">
              {selection.timeLabel}
            </p>
          )}
        </div>
        <p className="ml-auto shrink-0 text-right text-xs text-gray-500 dark:text-zinc-400">
          <span className="block text-sm">
            <span className="text-xl font-bold leading-6 text-emerald-600 dark:text-emerald-400">
              {available.length}
            </span>
            /{total}
          </span>
          {t("attendance.available", { slotCount })}
        </p>
        <button
          onClick={onClose}
          aria-label={t("results.close")}
          className="p-2 -mr-2 -mt-1 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <X className="w-5 h-5 text-gray-500 dark:text-zinc-400" />
        </button>
      </div>

      {/* Content: whoever is missing comes first */}
      <div className="p-5 max-h-[60vh] overflow-y-auto overscroll-contain space-y-5">
        {missingRequired.length > 0 && (
          <p className="rounded-lg bg-zinc-100 px-3 py-2 text-sm text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {t("attendance.requiredUnavailable", {
              names: missingRequired
                .map(({ displayName }) => displayName)
                .join(t("attendance.listSeparator")),
            })}
          </p>
        )}
        {partial.length > 0 && (
          <>
            <AvailableCounts slotUnit={slotUnit} attendance={attendance} />
            <PartialAttendees slotUnit={slotUnit} attendance={attendance} />
          </>
        )}
        <AttendeeGroup
          title={t("attendance.unavailable", { slotCount })}
          people={unavailable}
          tone="unavailable"
        />
        <AttendeeGroup
          title={t("attendance.available", { slotCount })}
          people={available}
          tone="available"
        />
        <AttendeeGroup
          title={t("results.notVoted")}
          people={notVoted}
          tone="notVoted"
        />
      </div>

      <div className="px-5 py-3 border-t border-gray-100 dark:border-zinc-800">
        {footer || <CloseButton onClose={onClose} />}
      </div>
    </BottomSheet>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  const t = useTranslations("joined");
  return (
    <button
      onClick={onClose}
      className="sm:hidden w-full py-2.5 text-sm font-medium text-gray-700 dark:text-zinc-300 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 rounded-lg transition-colors"
    >
      {t("results.close")}
    </button>
  );
}
