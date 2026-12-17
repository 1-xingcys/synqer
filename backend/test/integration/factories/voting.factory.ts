import { PrismaClient } from '@prisma/client';

/**
 * An event with ordered slots and one voter who is an expected participant.
 * Committed votes and the draft are given as slot indexes.
 */
export async function seedVotingEvent(
  prisma: PrismaClient,
  options: {
    slotCount: number;
    hasVoted?: boolean;
    committed?: number[];
    draft?: { slotIds: number[]; baselineSlotIds: number[] };
  },
) {
  const user = await prisma.user.create({ data: { displayName: 'Voter' } });
  const event = await prisma.event.create({ data: { title: 'Voting test' } });

  const slotIds: string[] = [];
  for (let index = 0; index < options.slotCount; index++) {
    const slot = await prisma.eventTimeSlot.create({
      data: {
        eventId: event.id,
        startMinute: 540 + index * 30,
        endMinute: 570 + index * 30,
        index,
      },
    });
    slotIds.push(slot.id);
  }

  await prisma.eventExpectedParticipant.create({
    data: {
      eventId: event.id,
      userId: user.id,
      hasVoted: options.hasVoted ?? false,
    },
  });

  if (options.committed?.length) {
    await prisma.eventVote.createMany({
      data: options.committed.map((i) => ({
        eventId: event.id,
        userId: user.id,
        slotId: slotIds[i],
      })),
    });
  }

  if (options.draft) {
    await prisma.eventStagedVote.create({
      data: {
        eventId: event.id,
        userId: user.id,
        slotIds: options.draft.slotIds.map((i) => slotIds[i]),
        baselineSlotIds: options.draft.baselineSlotIds.map((i) => slotIds[i]),
      },
    });
  }

  return { eventId: event.id, userId: user.id, slotIds };
}

/** Read back what the voter has committed and staged, as sorted slot IDs. */
export async function readVoterState(
  prisma: PrismaClient,
  eventId: string,
  userId: string,
) {
  const votes = await prisma.eventVote.findMany({ where: { eventId, userId } });
  const draft = await prisma.eventStagedVote.findUnique({
    where: { eventId_userId: { eventId, userId } },
  });
  const participant = await prisma.eventExpectedParticipant.findFirst({
    where: { eventId, userId },
  });

  return {
    committed: votes.map((v) => v.slotId).sort(),
    draft: draft && {
      slotIds: [...draft.slotIds].sort(),
      baselineSlotIds: [...draft.baselineSlotIds].sort(),
    },
    hasVoted: participant?.hasVoted ?? false,
  };
}
