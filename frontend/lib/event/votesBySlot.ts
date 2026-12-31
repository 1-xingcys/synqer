export function groupVotesBySlot<T extends { slotId: string }>(
  votes: T[],
): Record<string, T[]> {
  const votesBySlot: Record<string, T[]> = {};
  for (const vote of votes) {
    (votesBySlot[vote.slotId] ??= []).push(vote);
  }
  return votesBySlot;
}
