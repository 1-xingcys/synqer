import {
  type EventSlotAxisType,
  type EventSlotUnit,
  type Weekday,
} from "@/types/event";
import {
  axisSpanKey,
  axisSpanOfSlot,
  type AxisSpan,
} from "@/lib/event/axisSpan";
import { extendSlotRange, type SlotRange } from "@/lib/event/slotRange";
import { CANONICAL_WEEKDAY_ORDER } from "@/lib/event/event-time";

export type HostedResultSlot = {
  id: string;
  axisType: EventSlotAxisType;
  axisDate?: string | null;
  axisWeekday?: Weekday | null;
  startMinute: number;
  endMinute: number;
};

type MergedConfirmedRange = SlotRange & { slotIds: string[] };

export type HostedResultVote = {
  slotId: string;
  userId: string;
};

export type HostedResultExpectedParticipant = {
  id: string;
  lineUserId?: string | null;
  userId?: string | null;
  displayName?: string | null;
  hasVoted: boolean;
};

export type HostedResultSummaryParticipant = {
  name: string;
};

/** Someone who can make some of a confirmed range, but not all of it. */
export type HostedResultPartialParticipant = HostedResultSummaryParticipant & {
  availableRanges: SlotRange[];
};

export type HostedResultSummaryRange = {
  axis: AxisSpan;
  slotUnit: EventSlotUnit;
  startMinute: number;
  endMinute: number;
  availableCount: number;
  partialParticipants: HostedResultPartialParticipant[];
  unavailableParticipants: HostedResultSummaryParticipant[];
};

export type HostedEventResultSummary = {
  totalExpected: number;
  ranges: HostedResultSummaryRange[];
  notVotedParticipants: HostedResultSummaryParticipant[];
};

function sortSlots(slots: HostedResultSlot[]) {
  return [...slots].sort((left, right) => {
    if (
      left.axisType === "WEEKDAY" &&
      right.axisType === "WEEKDAY" &&
      left.axisWeekday &&
      right.axisWeekday
    ) {
      const weekdayDiff =
        CANONICAL_WEEKDAY_ORDER.indexOf(left.axisWeekday) -
        CANONICAL_WEEKDAY_ORDER.indexOf(right.axisWeekday);
      if (weekdayDiff !== 0) {
        return weekdayDiff;
      }

      return left.startMinute - right.startMinute;
    }

    const leftSpan = axisSpanOfSlot(left);
    const rightSpan = axisSpanOfSlot(right);
    if (leftSpan && rightSpan) {
      const leftKey = axisSpanKey(leftSpan);
      const rightKey = axisSpanKey(rightSpan);
      if (leftKey !== rightKey) {
        return leftKey.localeCompare(rightKey);
      }
    }

    return left.startMinute - right.startMinute;
  });
}

function mergeConfirmedSlots(
  slots: HostedResultSlot[],
  slotUnit: EventSlotUnit,
): MergedConfirmedRange[] {
  if (slots.length === 0) return [];

  const merged: MergedConfirmedRange[] = [];

  sortSlots(slots).forEach((slot) => {
    const span = axisSpanOfSlot(slot);
    if (!span) return;

    const next = {
      axis: span,
      startMinute: slot.startMinute,
      endMinute: slot.endMinute,
    };
    const current = merged[merged.length - 1];
    const extended = current && extendSlotRange(current, next, slotUnit);

    if (extended) {
      Object.assign(current, extended);
      current.slotIds.push(slot.id);
      return;
    }

    merged.push({ ...next, slotIds: [slot.id] });
  });

  return merged;
}

/** Who can make all, part or none of one confirmed range. */
function classifyParticipants({
  slotUnit,
  rangeSlots,
  participants,
  attendeeIndexesBySlot,
}: {
  slotUnit: EventSlotUnit;
  rangeSlots: HostedResultSlot[];
  participants: { name: string; index: number; hasVoted: boolean }[];
  attendeeIndexesBySlot: Map<string, Set<number>>;
}): Pick<
  HostedResultSummaryRange,
  "availableCount" | "partialParticipants" | "unavailableParticipants"
> {
  let availableCount = 0;
  const partialParticipants: HostedResultPartialParticipant[] = [];
  const unavailableParticipants: HostedResultSummaryParticipant[] = [];

  for (const { name, index, hasVoted } of participants) {
    const attendedSlots = rangeSlots.filter(({ id }) =>
      attendeeIndexesBySlot.get(id)?.has(index),
    );
    if (attendedSlots.length === rangeSlots.length) {
      availableCount += 1;
    } else if (!hasVoted) {
      continue;
    } else if (attendedSlots.length === 0) {
      unavailableParticipants.push({ name });
    } else {
      partialParticipants.push({
        name,
        availableRanges: mergeConfirmedSlots(attendedSlots, slotUnit),
      });
    }
  }

  const byName = (
    left: HostedResultSummaryParticipant,
    right: HostedResultSummaryParticipant,
  ) => left.name.localeCompare(right.name);

  return {
    availableCount,
    partialParticipants: partialParticipants.sort(byName),
    unavailableParticipants: unavailableParticipants.sort(byName),
  };
}

export function buildHostedEventResultSummary(opts: {
  slotUnit: EventSlotUnit;
  confirmedSlots: HostedResultSlot[];
  votes: HostedResultVote[];
  expectedParticipants: HostedResultExpectedParticipant[];
}): HostedEventResultSummary {
  const normalizedExpectedParticipants = opts.expectedParticipants.map(
    (participant, index) => {
      const name =
        participant.displayName?.trim() || participant.lineUserId?.trim();
      const candidateIds = [participant.userId, participant.lineUserId].filter(
        (value): value is string => Boolean(value),
      );
      return {
        name,
        candidateIds,
        participantIndex: index,
      };
    },
  );

  const expectedNameByParticipantIndex = new Map<number, string>();
  const expectedParticipantByIndex = new Map<
    number,
    HostedResultSummaryParticipant
  >();
  const expectedIndexById = new Map<string, number>();

  normalizedExpectedParticipants.forEach(
    ({ name, candidateIds, participantIndex }) => {
      if (!name) return;

      expectedNameByParticipantIndex.set(participantIndex, name);
      expectedParticipantByIndex.set(participantIndex, { name });
      candidateIds.forEach((id) => {
        expectedIndexById.set(id, participantIndex);
      });
    },
  );

  const totalExpected = expectedNameByParticipantIndex.size;
  const mergedRanges = mergeConfirmedSlots(opts.confirmedSlots, opts.slotUnit);
  const confirmedSlotIdSet = new Set(
    opts.confirmedSlots.map((slot) => slot.id),
  );
  const attendeeIndexesBySlot = new Map<string, Set<number>>();

  opts.votes.forEach((vote) => {
    if (!confirmedSlotIdSet.has(vote.slotId)) return;

    const participantIndex = expectedIndexById.get(vote.userId);
    if (participantIndex === undefined) return;

    if (!attendeeIndexesBySlot.has(vote.slotId)) {
      attendeeIndexesBySlot.set(vote.slotId, new Set());
    }
    attendeeIndexesBySlot.get(vote.slotId)?.add(participantIndex);
  });

  const participants = Array.from(
    expectedParticipantByIndex,
    ([index, participant]) => ({
      ...participant,
      index,
      hasVoted: opts.expectedParticipants[index].hasVoted,
    }),
  );
  const ranges = mergedRanges.map((range) => {
    const slotIds = new Set(range.slotIds);
    const { availableCount, partialParticipants, unavailableParticipants } =
      classifyParticipants({
        slotUnit: opts.slotUnit,
        rangeSlots: opts.confirmedSlots.filter(({ id }) => slotIds.has(id)),
        participants,
        attendeeIndexesBySlot,
      });

    return {
      axis: range.axis,
      slotUnit: opts.slotUnit,
      startMinute: range.startMinute,
      endMinute: range.endMinute,
      availableCount,
      partialParticipants,
      unavailableParticipants,
    };
  });

  const notVotedParticipants: HostedResultSummaryParticipant[] = [];
  expectedParticipantByIndex.forEach((participant, participantIndex) => {
    if (!opts.expectedParticipants[participantIndex].hasVoted) {
      notVotedParticipants.push(participant);
    }
  });
  notVotedParticipants.sort((left, right) =>
    left.name.localeCompare(right.name),
  );

  return {
    totalExpected,
    ranges,
    notVotedParticipants,
  };
}
