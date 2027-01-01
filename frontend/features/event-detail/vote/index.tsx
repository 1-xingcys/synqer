"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "@/hooks/useAuth";
import { useEventDetail } from "@/hooks/useEventDetail";
import { hasUserVoted } from "@/lib/event/votes";
import { EventStatus } from "@/types/event";
import {
  normalizeGranularity,
  normalizeShareVoteToChat,
  toVoteMode,
} from "@/lib/event/eventPreference";
import VoteTimeGrid from "./VoteTimeGrid";
import { VoteCalendar } from "./VoteCalendar";

export default function VoteTab() {
  const params = useParams();
  const eventId = params.eventId as string;
  const tJoined = useTranslations("joined");
  const { user } = useAuth();
  const { data } = useEventDetail(eventId);

  if (!data || !user) return null;
  if (data.event.status !== EventStatus.VOTING) return null;

  const currentUserHasVoted = hasUserVoted(
    data.expectedParticipants,
    user.id.toString(),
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
    // Missing while an older API is still being replaced by a deploy.
    hasSeenVoteGuide: user.hasSeenVoteGuide !== false,
  };

  if (data.event.schedule.slotUnit === "DAY") {
    return <VoteCalendar {...session} />;
  }

  return (
    <VoteTimeGrid
      {...session}
      timeZone={data.event.timeZone}
      capabilities={data.event.capabilities}
      defaultGranularity={normalizeGranularity(
        data.event.defaultGranularityMin,
      )}
    />
  );
}
