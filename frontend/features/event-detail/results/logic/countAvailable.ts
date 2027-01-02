import type { Vote } from "@/lib/event/votes";

/** How many of the selected people voted for every one of the slots. */
export function countAvailable(
  slotIds: string[],
  votesBySlot: Record<string, Vote[]>,
  selectedParticipants: ReadonlySet<string>,
): number {
  const voters = slotIds.map(
    (id) => new Set((votesBySlot[id] ?? []).map((vote) => vote.userId)),
  );
  return [...(voters[0] ?? [])].filter(
    (userId) =>
      selectedParticipants.has(userId) &&
      voters.every((slotVoters) => slotVoters.has(userId)),
  ).length;
}
