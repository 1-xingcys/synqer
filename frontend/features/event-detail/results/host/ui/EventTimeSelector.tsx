"use client";

import { type ReactNode, useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, Loader2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import type { Attendance } from "../../logic/attendance";
import type { SelectedTimeRange } from "../types";
import { EventTimeDetail } from "./EventTimeDetail";
import { EventTimeRow } from "./EventTimeRow";

interface EventTimeSelectorProps {
  selectedRanges: SelectedTimeRange[];
  getAttendance: (slotIds: string[]) => Attendance;
  onRemove: (id: string) => Promise<void>;
  hasConfirmedTime: boolean;
  hasStagedChanges: boolean;
  onCommit: () => void;
  onDiscard: () => void;
  isPatchPending: boolean;
  isCommitPending: boolean;
  isDiscardPending: boolean;
  isVotingPhase: boolean;
  headerAction?: ReactNode;
}

// Confirmation Dialog Component
interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  icon: LucideIcon;
  title: string;
  description?: string;
  cancelText: string;
  confirmText: string;
  isConfirmDisabled?: boolean;
}

function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  icon: Icon,
  title,
  description,
  cancelText,
  confirmText,
  isConfirmDisabled = false,
}: ConfirmDialogProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      className="w-80 rounded-xl border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="text-center">
        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
          <Icon className="w-6 h-6 text-orange-600 dark:text-orange-400" />
        </div>
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
          {title}
        </h3>
        {description && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400 whitespace-pre-line">
            {description}
          </p>
        )}
      </div>

      <div className="flex gap-3 mt-6">
        <button
          onClick={onClose}
          className="flex-1 px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors whitespace-nowrap"
        >
          {cancelText}
        </button>
        <button
          onClick={onConfirm}
          disabled={isConfirmDisabled}
          className="flex-1 px-4 py-2 text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap"
        >
          {confirmText}
        </button>
      </div>
    </Dialog>
  );
}

export function EventTimeSelector({
  selectedRanges,
  getAttendance,
  onRemove,
  hasConfirmedTime,
  hasStagedChanges,
  onCommit,
  onDiscard,
  isPatchPending,
  isCommitPending,
  isDiscardPending,
  isVotingPhase,
  headerAction,
}: EventTimeSelectorProps) {
  const tHosted = useTranslations("hosted");
  const [showCommitConfirm, setShowCommitConfirm] = useState(false);
  const [openRangeId, setOpenRangeId] = useState<string | null>(null);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);

  const handleCommitClick = () => {
    if (isVotingPhase) {
      setShowCommitConfirm(true);
      return;
    }
    void onCommit();
  };

  const handleConfirmCommit = () => {
    onCommit();
    setShowCommitConfirm(false);
  };

  const handleRemoveClick = async (rangeId: string) => {
    setPendingRemoveId(rangeId);
    try {
      await onRemove(rangeId);
    } finally {
      setPendingRemoveId((current) => (current === rangeId ? null : current));
    }
  };

  const openRange = selectedRanges.find((range) => range.id === openRangeId);
  const closeRange = useCallback(() => setOpenRangeId(null), []);

  const isEmpty = selectedRanges.length === 0;
  const isActionPending = isPatchPending || isCommitPending || isDiscardPending;

  const statusText = hasStagedChanges
    ? {
        label: tHosted("eventTimeSelector.statusPendingChanges"),
        className: "text-amber-600 dark:text-amber-400 border-none",
      }
    : hasConfirmedTime
      ? {
          label: tHosted("eventTimeSelector.statusConfirmed"),
          className: "text-emerald-600 dark:text-emerald-400 border-none",
        }
      : {
          label: tHosted("eventTimeSelector.statusUnconfirmed"),
          className: "text-amber-600 dark:text-amber-400 border-none",
        };
  if (isEmpty) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center justify-between gap-3">
          <h3 className="min-w-0 truncate font-semibold text-zinc-900 dark:text-zinc-100">
            {tHosted("eventTimeSelector.title")}
          </h3>
          <div className="flex items-center gap-2">
            <span
              className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${statusText.className}`}
            >
              {statusText.label}
            </span>
            {headerAction}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Time ranges list */}
        <div className="space-y-2">
          {selectedRanges.map((range) => (
            <EventTimeRow
              key={range.id}
              range={range}
              attendance={getAttendance(range.slotIds)}
              onOpen={() => setOpenRangeId(range.id)}
              onRemove={() => void handleRemoveClick(range.id)}
              isRemoving={pendingRemoveId === range.id}
              isRemoveDisabled={isActionPending}
            />
          ))}
        </div>
      </div>

      {hasStagedChanges && (
        <div className="px-4 pb-4 flex items-center gap-2">
          <button
            onClick={() => void onDiscard()}
            disabled={isActionPending}
            className="flex-1 px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <span className="inline-flex items-center justify-center gap-2">
              {isDiscardPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {tHosted("eventTimeSelector.discard")}
            </span>
          </button>
          <button
            onClick={handleCommitClick}
            disabled={isActionPending}
            className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            {isCommitPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {isCommitPending
              ? tHosted("eventTimeSelector.saving")
              : tHosted("eventTimeSelector.save")}
          </button>
        </div>
      )}

      {openRange && (
        <EventTimeDetail
          range={openRange}
          attendance={getAttendance(openRange.slotIds)}
          onClose={closeRange}
          onRemove={() => {
            closeRange();
            void handleRemoveClick(openRange.id);
          }}
          isRemoveDisabled={isActionPending}
        />
      )}

      <ConfirmDialog
        isOpen={showCommitConfirm}
        onClose={() => setShowCommitConfirm(false)}
        onConfirm={() => void handleConfirmCommit()}
        icon={AlertTriangle}
        title={tHosted("confirmDialog.votingWarning")}
        description={tHosted("confirmDialog.votingWarningDetail")}
        cancelText={tHosted("confirmDialog.cancel")}
        confirmText={
          isCommitPending
            ? tHosted("confirmDialog.confirming")
            : tHosted("confirmDialog.confirm")
        }
        isConfirmDisabled={isCommitPending}
      />
    </div>
  );
}
