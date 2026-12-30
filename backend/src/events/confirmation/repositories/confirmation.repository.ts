import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

/**
 * Data access for confirmed slots and the staged confirmation draft
 */
@Injectable()
export class ConfirmationRepository {
  constructor(private prisma: PrismaService) {}

  /**
   * Find which of the given slots belong to the event
   */
  async findSlotsByIdsAndEventId(eventId: string, slotIds: string[]) {
    return this.prisma.eventTimeSlot.findMany({
      where: {
        id: { in: slotIds },
        eventId,
      },
    });
  }

  /**
   * Delete every confirmed slot of an event
   */
  async deleteAllConfirmedSlots(
    eventId: string,
    prismaClient?: Prisma.TransactionClient,
  ) {
    const client = prismaClient || this.prisma;
    return client.confirmedEventTimeSlot.deleteMany({
      where: { eventId },
    });
  }

  /**
   * Create confirmed slots in bulk
   */
  async createConfirmedSlots(
    eventId: string,
    slotIds: string[],
    prismaClient?: Prisma.TransactionClient,
  ) {
    const client = prismaClient || this.prisma;
    if (slotIds.length === 0) return;
    return client.confirmedEventTimeSlot.createMany({
      data: slotIds.map((slotId) => ({
        eventId,
        slotId,
      })),
    });
  }

  /**
   * Run every write to an event's confirmation as a single critical section.
   * Read the draft inside the callback, through its transaction client.
   */
  async runInConfirmationLock<T>(
    eventId: string,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`confirmation:${eventId}`}, 0))`;
      return fn(tx);
    });
  }

  /**
   * Replace the confirmed slots. The caller must hold the confirmation lock.
   */
  async replaceConfirmedSlots(
    eventId: string,
    slotIds: string[],
    tx: Prisma.TransactionClient,
  ) {
    await this.deleteAllConfirmedSlots(eventId, tx);
    await this.createConfirmedSlots(eventId, slotIds, tx);
  }

  /**
   * Find the slot IDs currently confirmed for an event
   */
  async findConfirmedSlotIds(
    eventId: string,
    prismaClient?: Prisma.TransactionClient,
  ) {
    const client = prismaClient || this.prisma;
    const rows = await client.confirmedEventTimeSlot.findMany({
      where: { eventId },
      select: { slotId: true },
    });
    return rows.map((row) => row.slotId);
  }

  /**
   * Find an event's staged confirmation draft
   */
  async findStagedConfirmation(
    eventId: string,
    prismaClient?: Prisma.TransactionClient,
  ) {
    const client = prismaClient || this.prisma;
    return client.eventStagedConfirmation.findUnique({
      where: { eventId },
      select: {
        slotIds: true,
        baselineSlotIds: true,
        updatedAt: true,
      },
    });
  }

  /**
   * Upsert the staged confirmation draft
   */
  async upsertStagedConfirmation(
    eventId: string,
    slotIds: string[],
    baselineSlotIds: string[],
    prismaClient?: Prisma.TransactionClient,
  ) {
    const client = prismaClient || this.prisma;
    return client.eventStagedConfirmation.upsert({
      where: { eventId },
      create: {
        eventId,
        slotIds,
        baselineSlotIds,
      },
      update: {
        slotIds,
        baselineSlotIds,
      },
    });
  }

  /**
   * Delete the staged confirmation draft
   */
  async deleteStagedConfirmation(
    eventId: string,
    prismaClient?: Prisma.TransactionClient,
  ) {
    const client = prismaClient || this.prisma;
    return client.eventStagedConfirmation.deleteMany({
      where: { eventId },
    });
  }

  /**
   * Turn the draft into confirmed slots and clear it. The caller must hold the
   * confirmation lock.
   */
  async commitStagedConfirmation(
    eventId: string,
    slotIds: string[],
    tx: Prisma.TransactionClient,
  ) {
    await this.replaceConfirmedSlots(eventId, slotIds, tx);
    await this.deleteStagedConfirmation(eventId, tx);
  }

  /**
   * Find an event with its confirmed slots
   */
  async findEventWithConfirmedSlots(eventId: string) {
    return this.prisma.event.findUnique({
      where: { id: eventId },
      include: {
        confirmedTimeSlots: {
          include: {
            slot: {
              select: {
                id: true,
                axisType: true,
                axisDate: true,
                axisWeekday: true,
                startMinute: true,
                endMinute: true,
              },
            },
          },
        },
      },
    });
  }

  /**
   * Find an event's basic info
   */
  async findEventBasicInfo(eventId: string) {
    return this.prisma.event.findUnique({
      where: { id: eventId },
    });
  }
}
