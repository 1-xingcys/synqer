import type { Participant, Vote } from "@/components/time-grid/types";
import type { EventDetailData } from "@/hooks/useEventDetail";
import type { HostedEventDetailData } from "@/hooks/useHostedEventDetail";

// Guests and the host load different responses, so each has its own mapping.

export function guestResultsParticipants(
  participants: EventDetailData["expectedParticipants"],
): Participant[] {
  return participants.map((p) => ({
    userId: p.userId || p.user?.id || p.id,
    displayName: p.user?.displayName || p.lineUserId || "Unknown",
    pictureUrl: p.user?.avatarUrl || undefined,
    hasVoted: p.hasVoted,
  }));
}

export function hostResultsParticipants(
  participants: HostedEventDetailData["expectedParticipants"],
): Participant[] {
  return participants.map((p) => ({
    userId: p.userId || p.id,
    displayName: p.displayName || "Unknown",
    pictureUrl: p.pictureUrl,
    hasVoted: p.hasVoted,
  }));
}

export function votesWithPictures(
  votes: Vote[],
  participants: Participant[],
): Vote[] {
  const pictureByUserId = new Map(
    participants.map((p) => [p.userId, p.pictureUrl]),
  );
  return votes.map((vote) => ({
    ...vote,
    pictureUrl: pictureByUserId.get(vote.userId),
  }));
}
