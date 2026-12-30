import { PrismaClient } from '@prisma/client';

/**
 * An event with ordered slots and its host. Confirmed slots and the draft are
 * given as slot indexes.
 */
export async function seedHostedEvent(
  prisma: PrismaClient,
  options: {
    slotCount: number;
    confirmed?: number[];
    draft?: { slotIds: number[]; baselineSlotIds: number[] };
  },
) {
  const user = await prisma.user.create({ data: { displayName: 'Host' } });
  const event = await prisma.event.create({
    data: { title: 'Confirmation test', ownerId: user.id },
  });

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

  if (options.confirmed?.length) {
    await prisma.confirmedEventTimeSlot.createMany({
      data: options.confirmed.map((i) => ({
        eventId: event.id,
        slotId: slotIds[i],
      })),
    });
  }

  if (options.draft) {
    await prisma.eventStagedConfirmation.create({
      data: {
        eventId: event.id,
        slotIds: options.draft.slotIds.map((i) => slotIds[i]),
        baselineSlotIds: options.draft.baselineSlotIds.map((i) => slotIds[i]),
      },
    });
  }

  return { eventId: event.id, userId: user.id, slotIds };
}

/** Read back what is confirmed and staged for an event, as sorted slot IDs. */
export async function readConfirmationState(
  prisma: PrismaClient,
  eventId: string,
) {
  const confirmed = await prisma.confirmedEventTimeSlot.findMany({
    where: { eventId },
  });
  const draft = await prisma.eventStagedConfirmation.findUnique({
    where: { eventId },
  });

  return {
    confirmed: confirmed.map((c) => c.slotId).sort(),
    draft: draft && {
      slotIds: [...draft.slotIds].sort(),
      baselineSlotIds: [...draft.baselineSlotIds].sort(),
    },
  };
}
