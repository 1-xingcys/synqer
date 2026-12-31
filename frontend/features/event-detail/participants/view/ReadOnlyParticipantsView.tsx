"use client";

import { useTranslations } from "next-intl";
import { ParticipantRow } from "../components";
import { SelectedParticipant } from "../types";

interface ReadOnlyParticipantsViewProps {
  selectedParticipants: SelectedParticipant[];
  isHost: (userId?: string) => boolean;
}

export function ReadOnlyParticipantsView({
  selectedParticipants,
  isHost,
}: ReadOnlyParticipantsViewProps) {
  const t = useTranslations();

  return (
    <div className="max-w-xl mx-auto">
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div className="border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex items-center justify-between">
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
            {t("hosted.participantsPage.participants")}
          </h3>
          <span className="text-sm text-zinc-500 dark:text-zinc-400">
            ({selectedParticipants.length})
          </span>
        </div>

        <div className="p-4">
          {selectedParticipants.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400 text-center py-4">
              {t("hosted.participantsPage.noParticipants")}
            </p>
          ) : (
            <div className="space-y-1">
              {selectedParticipants.map((participant, index) => (
                <ParticipantRow
                  key={`${participant.lineUserId || participant.userId || index}`}
                  displayName={participant.displayName}
                  pictureUrl={participant.pictureUrl}
                  isSelected
                  hasVoted={participant.hasVoted}
                  showStatus
                  variant="selected"
                  isHost={isHost(participant.userId)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
