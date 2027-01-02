import type { TimeSlot } from "@/components/time-grid/types";
import type { Participant, Vote } from "@/lib/event/votes";

/** Neighbouring slots that share something, as positions within their run. */
interface Stretch {
  start: number;
  length: number;
}

export interface AvailabilityStretch extends Stretch {
  isAvailable: boolean;
}

export interface CountStretch extends Stretch {
  count: number;
  /** More people than in some other stretch, and no fewer than in any. */
  isBest: boolean;
}

export interface PartialAttendee {
  participant: Participant;
  /** How much of the selection they can make, between 0 and 1. */
  availableRatio: number;
  stretchesByRun: AvailabilityStretch[][];
}

/** How the selected people relate to the whole of a selection. */
export interface Attendance {
  /** The selected slots, split where time or days are missing. */
  runs: TimeSlot[][];
  total: number;
  available: Participant[];
  partial: PartialAttendee[];
  unavailable: Participant[];
  notVoted: Participant[];
  /** Split wherever the people change, even if the number stays the same. */
  countsByRun: CountStretch[][];
}

export function buildAttendance({
  runs,
  votesBySlot,
  participants,
}: {
  runs: TimeSlot[][];
  votesBySlot: Record<string, Vote[]>;
  participants: Participant[];
}): Attendance {
  const slotIds = runs.flat().map((slot) => slot.id);
  const votersBySlot = new Map(
    slotIds.map((id) => [
      id,
      new Set((votesBySlot[id] ?? []).map((vote) => vote.userId)),
    ]),
  );
  const canMake = (participant: Participant, slotId: string) =>
    votersBySlot.get(slotId)?.has(participant.userId) ?? false;

  const available: Participant[] = [];
  const partial: PartialAttendee[] = [];
  const unavailable: Participant[] = [];
  const notVoted: Participant[] = [];
  for (const participant of participants) {
    if (!participant.hasVoted) {
      notVoted.push(participant);
      continue;
    }
    const made = slotIds.filter((id) => canMake(participant, id)).length;
    if (made === 0) unavailable.push(participant);
    else if (made === slotIds.length) available.push(participant);
    else {
      partial.push({
        participant,
        availableRatio: made / slotIds.length,
        stretchesByRun: runs.map((run) =>
          stretchesOf(run.map((slot) => canMake(participant, slot.id))).map(
            ({ value, ...stretch }) => ({ ...stretch, isAvailable: value }),
          ),
        ),
      });
    }
  }

  const presentAt = (slotId: string) =>
    partial.filter(({ participant }) => canMake(participant, slotId));
  const countsByRun = runs.map((run) =>
    stretchesOf(
      run.map((slot) =>
        presentAt(slot.id)
          .map(({ participant }) => participant.userId)
          .join(),
      ),
    ).map(({ start, length }) => ({
      start,
      length,
      count: available.length + presentAt(run[start].id).length,
    })),
  );
  const allCounts = countsByRun.flat().map(({ count }) => count);
  const most = Math.max(...allCounts);
  const hasDifference = allCounts.some((count) => count !== most);

  return {
    runs,
    total: participants.length,
    available,
    partial,
    unavailable,
    notVoted,
    countsByRun: countsByRun.map((counts) =>
      counts.map((stretch) => ({
        ...stretch,
        isBest: hasDifference && stretch.count === most,
      })),
    ),
  };
}

/** Everyone who cannot make all of it, in the order the sheet lists them. */
export function listNotFullyAvailable({
  partial,
  unavailable,
  notVoted,
}: Attendance): {
  participant: Participant;
  availableRatio: number | "notVoted";
}[] {
  return [
    ...partial,
    ...unavailable.map((participant) => ({ participant, availableRatio: 0 })),
    ...notVoted.map((participant) => ({
      participant,
      availableRatio: "notVoted" as const,
    })),
  ];
}

function stretchesOf<T>(values: T[]): (Stretch & { value: T })[] {
  const stretches: (Stretch & { value: T })[] = [];
  values.forEach((value, index) => {
    const last = stretches[stretches.length - 1];
    if (last && last.value === value) last.length += 1;
    else stretches.push({ start: index, length: 1, value });
  });
  return stretches;
}
