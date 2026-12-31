export interface Vote {
  slotId: string;
  userId: string;
  userDisplayName: string;
  pictureUrl?: string;
}

export interface Participant {
  userId: string;
  displayName: string;
  pictureUrl?: string;
  hasVoted: boolean;
}

/** `userId` is undefined while the visitor is unknown, who has not voted. */
export function hasUserVoted(
  participants: {
    userId?: string | null;
    user?: { id: string } | null;
    hasVoted: boolean;
  }[],
  userId: string | undefined,
): boolean {
  if (!userId) return false;
  return participants.some(
    (participant) =>
      (participant.userId === userId || participant.user?.id === userId) &&
      participant.hasVoted,
  );
}
