import type { Vote } from "@/components/time-grid/types";

/** One vote per selected person who voted for every one of the slots. */
export function votesCoveringAll(
  slotIds: string[],
  votesBySlot: Record<string, Vote[]>,
  selectedParticipants: Set<string>,
): Vote[] {
  const byUser = new Map<string, { vote: Vote; slots: Set<string> }>();
  for (const slotId of slotIds) {
    for (const vote of votesBySlot[slotId] ?? []) {
      if (!selectedParticipants.has(vote.userId)) continue;
      const entry = byUser.get(vote.userId);
      if (entry) entry.slots.add(slotId);
      else byUser.set(vote.userId, { vote, slots: new Set([slotId]) });
    }
  }
  return [...byUser.values()]
    .filter(({ slots }) => slots.size === slotIds.length)
    .map(({ vote }) => vote);
}
