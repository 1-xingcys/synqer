"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { BottomSheet } from "@/components/ui/Dialog";
import { AlertCircle, Check, X, Info } from "lucide-react";
import type { Vote, Participant } from "@/lib/event/votes";
import { ResultsAvailabilityMode, ResultsSelection } from "../../types";
import { PeopleSection, type Person } from "./PeopleSection";
import { AddButtonView, CloseButtonView } from "./footerViews";

interface SlotDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  selection: ResultsSelection;
  voters: Vote[];
  nonVoters: Participant[];
  notVoted: Participant[];
  totalFiltered: number;
  mode?: ResultsAvailabilityMode;
  /** Shown when the selection covers more than one column or day. */
  rangeHint: string;
  // Host-only props for adding to event time
  canAddToEventTime?: boolean;
  isVotingPhase?: boolean;
  onAddToEventTime?: (slotIds: string[]) => Promise<boolean>;
}

const toPerson = (participant: Participant): Person => ({
  userId: participant.userId,
  name: participant.displayName,
  pictureUrl: participant.pictureUrl,
});

export function SlotDetailModal({
  isOpen,
  onClose,
  selection,
  voters,
  nonVoters,
  notVoted,
  totalFiltered,
  mode = "available",
  rangeHint,
  canAddToEventTime = false,
  isVotingPhase = false,
  onAddToEventTime,
}: SlotDetailModalProps) {
  const t = useTranslations("joined");
  const [isAdding, setIsAdding] = useState(false);

  const availablePeople = voters.map((vote) => ({
    userId: vote.userId,
    name: vote.userDisplayName,
    pictureUrl: vote.pictureUrl,
  }));

  const isUnavailableMode = mode === "unavailable";
  const primaryCount = isUnavailableMode ? nonVoters.length : voters.length;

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
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-zinc-800 bg-linear-to-r from-gray-50 to-transparent dark:from-zinc-800/50 dark:to-transparent">
        <div>
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
            {selection.dateLabel}
          </h3>
          {selection.timeLabel && (
            <p className="text-sm text-gray-500 dark:text-zinc-400 font-mono">
              {selection.timeLabel}
            </p>
          )}
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <X className="w-5 h-5 text-gray-500 dark:text-zinc-400" />
        </button>
      </div>

      {/* Content */}
      <div className="p-5 max-h-[60vh] overflow-y-auto overscroll-contain">
        {/* Summary */}
        <div className="mb-4 pb-4 border-b border-gray-100 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  isUnavailableMode
                    ? "bg-[#ffe4e6] dark:bg-[#8813374D]"
                    : "bg-emerald-100 dark:bg-emerald-900/30"
                }`}
              >
                {isUnavailableMode ? (
                  <X className="w-4 h-4 text-[#be123c] dark:text-[#fda4af]" />
                ) : (
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                )}
              </div>
              <div>
                <span
                  className={`text-lg font-bold ${
                    isUnavailableMode
                      ? "text-[#be123c] dark:text-[#fda4af]"
                      : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {primaryCount}
                </span>
                <span className="text-sm text-gray-500 dark:text-zinc-400 ml-1">
                  / {totalFiltered}
                </span>
              </div>
            </div>
            <span className="text-sm text-gray-500 dark:text-zinc-400">
              {isUnavailableMode
                ? t("results.unavailableParticipants")
                : t("results.availableParticipants")}
            </span>
          </div>
          {/* Range hint */}
          {selection.isRange && (
            <p className="mt-2 text-xs text-gray-400 dark:text-zinc-500 flex items-center gap-1">
              <Info className="w-3 h-3" />
              {rangeHint}
            </p>
          )}
        </div>

        {isUnavailableMode ? (
          <>
            <PeopleSection
              icon={X}
              title={t("results.unavailableParticipants")}
              people={nonVoters.map(toPerson)}
              tone="unavailable"
              emptyText={
                notVoted.length === 0
                  ? t("everyoneAvailable")
                  : t("results.noOneUnavailable")
              }
              className="mb-5"
            />
            <PeopleSection
              icon={Check}
              title={t("results.availableParticipants")}
              people={availablePeople}
              tone="muted"
            />
          </>
        ) : (
          <>
            <PeopleSection
              icon={Check}
              title={t("results.availableParticipants")}
              people={availablePeople}
              tone="available"
              emptyText={t("results.noOneAvailable")}
              className="mb-5"
            />
            <PeopleSection
              icon={X}
              title={t("results.unavailableParticipants")}
              people={nonVoters.map(toPerson)}
              tone="muted"
            />
          </>
        )}

        <PeopleSection
          icon={AlertCircle}
          title={t("results.notVoted")}
          people={notVoted.map(toPerson)}
          tone="notVoted"
          className="mt-5"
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
