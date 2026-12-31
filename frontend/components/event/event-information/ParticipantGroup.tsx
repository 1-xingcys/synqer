"use client";

import { useTranslations } from "next-intl";
import { AlertCircle, CheckCheck } from "lucide-react";
import { cn } from "@/lib/ui/utils";
import type { EventInformationParticipant } from "./types";
import { ParticipantItem } from "./ParticipantItem";

interface ParticipantGroupProps {
  /** Which group this is: people who voted, or people who have not. */
  hasVoted: boolean;
  participants: EventInformationParticipant[];
  currentUserId?: string;
}

/** A heading with a count, and everyone who has or has not voted. */
export function ParticipantGroup({
  hasVoted,
  participants,
  currentUserId,
}: ParticipantGroupProps) {
  const t = useTranslations();

  if (participants.length === 0) return null;
  const Icon = hasVoted ? CheckCheck : AlertCircle;

  return (
    <div className={hasVoted ? "my-2 sm:my-4" : undefined}>
      <h3
        className={cn(
          "text-xs font-semibold uppercase tracking-wider mb-3 flex items-center justify-between",
          hasVoted
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-amber-600 dark:text-amber-400",
        )}
      >
        <span className="flex items-center gap-1.5">
          <Icon className="w-3.5 h-3.5" />
          {t(
            hasVoted ? "participantStatus.voted" : "participantStatus.notVoted",
          )}
        </span>
        <span>{participants.length}</span>
      </h3>
      <ul className={hasVoted ? undefined : "space-y-3"}>
        {participants.map((participant) => (
          <ParticipantItem
            key={participant.id}
            displayName={
              participant.user?.displayName || t("joinedEvents.unknownHost")
            }
            avatarUrl={participant.user?.avatarUrl || undefined}
            isCurrentUser={
              !!currentUserId &&
              (participant.userId === currentUserId ||
                participant.user?.id === currentUserId)
            }
            hasVoted={hasVoted}
            isNotRegistered={
              !hasVoted && !participant.userId && !participant.user
            }
          />
        ))}
      </ul>
    </div>
  );
}
