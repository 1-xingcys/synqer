"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "@/hooks/useAuth";
import { useEventDetail } from "@/hooks/useEventDetail";
import { EventStatus } from "@/types/event";
import {
  normalizeGranularity,
  normalizeShareVoteToChat,
  toVoteMode,
} from "@/lib/event/eventPreference";
import VotingGrid from "@/features/time-grid/voting-grid";
import { DayVotingCalendar } from "@/features/time-grid/voting-grid/DayVotingCalendar";

export default function VoteTab() {
  const params = useParams();
  const eventId = params.eventId as string;
  const tJoined = useTranslations("joined");
  const { user } = useAuth();
  const { data } = useEventDetail(eventId);

  if (!data || !user) return null;
  if (data.event.status !== EventStatus.VOTING) return null;

  const currentUserHasVoted = data.expectedParticipants.some(
    (participant) =>
      (participant.userId === user.id.toString() ||
        participant.user?.id === user.id.toString()) &&
      participant.hasVoted,
  );

  const session = {
    slots: data.slots,
    votes: data.votes,
    stagedVote: data.stagedVote,
    currentUserHasVoted,
    currentUserId: user.id.toString(),
    eventId,
    eventTitle: data.event.title || tJoined("untitledEvent"),
    defaultVoteMode: toVoteMode(data.event.defaultVoteMode),
    shareVoteToChat: normalizeShareVoteToChat(data.event.shareVoteToChat),
    votingDeadline: data.event.votingDeadline,
  };

  if (data.event.schedule.slotUnit === "DAY") {
    return <DayVotingCalendar {...session} />;
  }

  return (
    <VotingGrid
      {...session}
      timeZone={data.event.timeZone}
      capabilities={data.event.capabilities}
      defaultGranularity={normalizeGranularity(
        data.event.defaultGranularityMin,
      )}
    />
  );
}
