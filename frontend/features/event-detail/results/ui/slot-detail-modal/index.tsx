"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { BottomSheet } from "@/components/ui/Dialog";
import type { EventSlotUnit } from "@/types/event";
import type { Attendance } from "../../logic/attendance";
import type { ResultsSelection } from "../../types";
import { AttendeeGroup } from "./AttendeeGroup";
import { AvailableCounts } from "./AvailableCounts";
import { PartialAttendees } from "./PartialAttendees";
import { AddButtonView, CloseButtonView } from "./footerViews";

interface SlotDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  selection: ResultsSelection;
  slotUnit: EventSlotUnit;
  attendance: Attendance;
  // Host-only props for adding to event time
  canAddToEventTime?: boolean;
  isVotingPhase?: boolean;
  onAddToEventTime?: (slotIds: string[]) => Promise<boolean>;
}

/** Who can make a selection, and when the rest of them can. */
export function SlotDetailModal({
  isOpen,
  onClose,
  selection,
  slotUnit,
  attendance,
  canAddToEventTime = false,
  isVotingPhase = false,
  onAddToEventTime,
}: SlotDetailModalProps) {
  const t = useTranslations("joined");
  const [isAdding, setIsAdding] = useState(false);
  const { total, available, partial, unavailable, notVoted } = attendance;
  // A single slot has no "throughout" to speak of.
  const hasMultipleSlots = selection.slotIds.length > 1;
  const availableLabel = t(
    hasMultipleSlots
      ? "attendance.availableThroughout"
      : "attendance.available",
  );

  const handleConfirmAdd = async () => {
    if (!onAddToEventTime || isAdding) return;

    setIsAdding(true);
    try {
      const success = await onAddToEventTime(selection.slotIds);
      if (success) {
        onClose();
      }
    } finally {
      setIsAdding(false);
    }
  };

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
                  t("attendance.rangeSeparator")}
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
          {availableLabel}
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
        {partial.length > 0 && (
          <>
            <AvailableCounts slotUnit={slotUnit} attendance={attendance} />
            <PartialAttendees slotUnit={slotUnit} attendance={attendance} />
          </>
        )}
        <AttendeeGroup
          title={t(
            hasMultipleSlots
              ? "attendance.unavailableThroughout"
              : "attendance.unavailable",
          )}
          people={unavailable}
          tone="unavailable"
        />
        <AttendeeGroup
          title={availableLabel}
          people={available}
          tone="available"
        />
        <AttendeeGroup
          title={t("results.notVoted")}
          people={notVoted}
          tone="notVoted"
        />
      </div>

      {/* Footer - Add to Event Time (for Host) or Close (mobile) */}
      <div className="px-5 py-3 border-t border-gray-100 dark:border-zinc-800">
        {canAddToEventTime && onAddToEventTime ? (
          <AddButtonView
            isVotingPhase={isVotingPhase}
            onAdd={() => void handleConfirmAdd()}
            isLoading={isAdding}
          />
        ) : (
          <CloseButtonView onClose={onClose} t={t} />
        )}
      </div>
    </BottomSheet>
  );
}
