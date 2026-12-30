import { BadRequestException } from '@nestjs/common';
import { TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConfirmationRepository } from '../repositories/confirmation.repository';
import { EventBaseRepository } from '../../shared/repositories/event.repository';
import { TimeSlotRepository } from '../../shared/repositories/time-slot.repository';
import { EventAuthorizationService } from '../../shared/services/event-authorization.service';
import { EventStatusService } from '../../shared/services/event-status.service';
import { ConfirmationService } from './confirmation.service';
import {
  createIntegrationModule,
  resetDatabase,
} from '../../../../test/integration/support/database';
import {
  holdNextCall,
  settledOrBlockedOnLock,
} from '../../../../test/integration/support/concurrency';
import {
  readConfirmationState,
  seedHostedEvent,
} from '../../../../test/integration/factories/confirmation.factory';

describe('ConfirmationService (integration)', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let repository: ConfirmationRepository;
  let service: ConfirmationService;

  beforeAll(async () => {
    moduleRef = await createIntegrationModule([
      ConfirmationRepository,
      EventBaseRepository,
      TimeSlotRepository,
      EventAuthorizationService,
      EventStatusService,
      ConfirmationService,
    ]);
    prisma = moduleRef.get(PrismaService);
    repository = moduleRef.get(ConfirmationRepository);
    service = moduleRef.get(ConfirmationService);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  beforeEach(async () => {
    jest.restoreAllMocks();
    await resetDatabase(prisma);
  });

  /**
   * Hold `first` right after it calls `holdAfter`, send `second` into that
   * window, then let both finish.
   */
  const race = async (
    holdAfter: 'findStagedConfirmation' | 'deleteAllConfirmedSlots',
    first: () => Promise<unknown>,
    second: () => Promise<unknown>,
  ) => {
    const hold = holdNextCall(repository, holdAfter);
    const firstRequest = first();
    await hold.reached;
    const secondRequest = second();
    await settledOrBlockedOnLock(prisma, secondRequest);
    hold.release();
    return Promise.allSettled([firstRequest, secondRequest]);
  };

  const fulfilled = expect.objectContaining({ status: 'fulfilled' }) as unknown;

  describe('updateStagedConfirmation', () => {
    it('keeps both slots when a PATCH arrives while another is mid-write', async () => {
      const { eventId, userId, slotIds } = await seedHostedEvent(prisma, {
        slotCount: 4,
      });
      const add = (slotId: string) => () =>
        service.updateStagedConfirmation(eventId, userId, {
          addSlotIds: [slotId],
        });

      const results = await race(
        'findStagedConfirmation',
        add(slotIds[0]),
        add(slotIds[1]),
      );

      expect(results).toEqual([fulfilled, fulfilled]);
      const state = await readConfirmationState(prisma, eventId);
      expect(state.draft?.slotIds).toEqual([slotIds[0], slotIds[1]].sort());
    });

    it('keeps every slot from a burst of concurrent PATCHes', async () => {
      const { eventId, userId, slotIds } = await seedHostedEvent(prisma, {
        slotCount: 8,
      });

      await Promise.all(
        slotIds.map((slotId) =>
          service.updateStagedConfirmation(eventId, userId, {
            addSlotIds: [slotId],
          }),
        ),
      );

      const state = await readConfirmationState(prisma, eventId);
      expect(state.draft?.slotIds).toEqual([...slotIds].sort());
    });
  });

  describe('commitStagedConfirmation', () => {
    it('keeps a PATCH that lands while the commit is in flight', async () => {
      const { eventId, userId, slotIds } = await seedHostedEvent(prisma, {
        slotCount: 4,
        confirmed: [0],
        draft: { slotIds: [0, 1], baselineSlotIds: [0] },
      });

      const results = await race(
        'findStagedConfirmation',
        () => service.commitStagedConfirmation(eventId, userId),
        () =>
          service.updateStagedConfirmation(eventId, userId, {
            addSlotIds: [slotIds[2]],
          }),
      );

      expect(results).toEqual([fulfilled, fulfilled]);
      expect(await readConfirmationState(prisma, eventId)).toEqual({
        confirmed: [slotIds[0], slotIds[1]].sort(),
        draft: {
          slotIds: [slotIds[0], slotIds[1], slotIds[2]].sort(),
          baselineSlotIds: [slotIds[0], slotIds[1]].sort(),
        },
      });
    });

    it('includes a PATCH that was already mid-write when the commit arrived', async () => {
      const { eventId, userId, slotIds } = await seedHostedEvent(prisma, {
        slotCount: 4,
        draft: { slotIds: [0], baselineSlotIds: [] },
      });

      const results = await race(
        'findStagedConfirmation',
        () =>
          service.updateStagedConfirmation(eventId, userId, {
            addSlotIds: [slotIds[1]],
          }),
        () => service.commitStagedConfirmation(eventId, userId),
      );

      expect(results).toEqual([fulfilled, fulfilled]);
      expect(await readConfirmationState(prisma, eventId)).toEqual({
        confirmed: [slotIds[0], slotIds[1]].sort(),
        draft: null,
      });
    });

    it('rejects a duplicate commit as having no draft left', async () => {
      const { eventId, userId, slotIds } = await seedHostedEvent(prisma, {
        slotCount: 2,
        draft: { slotIds: [0], baselineSlotIds: [] },
      });
      const commit = () => service.commitStagedConfirmation(eventId, userId);

      const results = await race('deleteAllConfirmedSlots', commit, commit);

      expect(results).toEqual([
        fulfilled,
        {
          status: 'rejected',
          reason: new BadRequestException('尚無暫存活動時間可提交'),
        },
      ]);
      expect(await readConfirmationState(prisma, eventId)).toEqual({
        confirmed: [slotIds[0]],
        draft: null,
      });
    });
  });

  describe('discardStagedConfirmation', () => {
    it('is not undone by a PATCH that was already mid-write', async () => {
      const { eventId, userId, slotIds } = await seedHostedEvent(prisma, {
        slotCount: 2,
        draft: { slotIds: [0], baselineSlotIds: [] },
      });

      const results = await race(
        'findStagedConfirmation',
        () =>
          service.updateStagedConfirmation(eventId, userId, {
            addSlotIds: [slotIds[1]],
          }),
        () => service.discardStagedConfirmation(eventId, userId),
      );

      expect(results).toEqual([fulfilled, fulfilled]);
      const state = await readConfirmationState(prisma, eventId);
      expect(state.draft).toBeNull();
    });
  });

  describe('confirmEventTime', () => {
    it('lets two overlapping confirms of the same slot both succeed', async () => {
      const { eventId, userId, slotIds } = await seedHostedEvent(prisma, {
        slotCount: 2,
      });
      const confirm = () =>
        service.confirmEventTime(eventId, userId, { slotIds: [slotIds[0]] });

      const results = await race('deleteAllConfirmedSlots', confirm, confirm);

      expect(results).toEqual([fulfilled, fulfilled]);
      const state = await readConfirmationState(prisma, eventId);
      expect(state.confirmed).toEqual([slotIds[0]]);
    });
  });

  describe('cancelConfirmedTime', () => {
    it('clears what a confirm already mid-write goes on to save', async () => {
      const { eventId, userId, slotIds } = await seedHostedEvent(prisma, {
        slotCount: 2,
      });

      const results = await race(
        'deleteAllConfirmedSlots',
        () =>
          service.confirmEventTime(eventId, userId, { slotIds: [slotIds[0]] }),
        () => service.cancelConfirmedTime(eventId, userId),
      );

      expect(results).toEqual([fulfilled, fulfilled]);
      const state = await readConfirmationState(prisma, eventId);
      expect(state.confirmed).toEqual([]);
    });
  });
});
