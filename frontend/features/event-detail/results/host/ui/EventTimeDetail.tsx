"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatMinuteRange } from "@/lib/event/event-time";
import type { Attendance } from "../../logic/attendance";
import { selectionDateLabels } from "../../logic/selectionDateLabels";
import { SlotDetailModal } from "../../ui/slot-detail-modal";
import type { SelectedTimeRange } from "../types";

interface EventTimeDetailProps {
  range: SelectedTimeRange;
  attendance: Attendance;
  onClose: () => void;
  onRemove: () => void;
  isRemoveDisabled: boolean;
}

/** An event time in the sheet the heatmap also opens, with a way to remove it. */
export function EventTimeDetail({
  range,
  attendance,
  onClose,
  onRemove,
  isRemoveDisabled,
}: EventTimeDetailProps) {
  const locale = useLocale();
  const t = useTranslations("hosted.eventTimeSelector");

  return (
    <SlotDetailModal
      isOpen
      onClose={onClose}
      selection={{
        slotIds: range.slotIds,
        dateLabels: selectionDateLabels([range.axis], locale),
        timeLabel:
          range.slotUnit === "DAY"
            ? undefined
            : formatMinuteRange(range.startMinute, range.endMinute),
      }}
      slotUnit={range.slotUnit}
      attendance={attendance}
      footer={
        !range.isToBeRemoved && (
          <button
            onClick={onRemove}
            disabled={isRemoveDisabled}
            className="w-full py-2.5 text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t("remove")}
          </button>
        )
      }
    />
  );
}
