import { TestingModule } from '@nestjs/testing';
import { EventSlotUnit } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  createIntegrationModule,
  resetDatabase,
} from '../../../../test/integration/support/database';
import { ConfirmationRepository } from '../../confirmation/repositories/confirmation.repository';
import { ConfirmationService } from '../../confirmation/services/confirmation.service';
import { EventBaseRepository } from '../../shared/repositories/event.repository';
import { TimeSlotRepository } from '../../shared/repositories/time-slot.repository';
import { ConfirmedTimeService } from '../../shared/services/confirmed-time.service';
import { EventAuthorizationService } from '../../shared/services/event-authorization.service';
import { EventCapabilitiesService } from '../../shared/services/event-capabilities.service';
import { EventMapperService } from '../../shared/services/event-mapper.service';
import { EventScheduleService } from '../../shared/services/event-schedule.service';
import { EventStatusService } from '../../shared/services/event-status.service';
import { TimeSlotService } from '../../shared/services/time-slot.service';
import { VoteMode } from '../../voting/dto/vote-event.dto';
import { VoteRepository } from '../../voting/repositories/vote.repository';
import { VoteService } from '../../voting/services/vote.service';
import { EventRepository } from '../repositories/event.repository';
import { EventCreationService } from './event-creation.service';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('Event lifecycle (integration)', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;

  beforeAll(async () => {
    moduleRef = await createIntegrationModule([
      ConfirmationRepository,
      ConfirmationService,
      ConfirmedTimeService,
      EventAuthorizationService,
      EventBaseRepository,
      EventCapabilitiesService,
      EventCreationService,
      EventMapperService,
      EventRepository,
      EventScheduleService,
      EventStatusService,
      TimeSlotRepository,
      TimeSlotService,
      VoteRepository,
      VoteService,
    ]);
    prisma = moduleRef.get(PrismaService);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  /** Create an event, then vote for and confirm every slot. */
  async function runLifecycle(
    input: Partial<Parameters<EventCreationService['create']>[0]>,
  ) {
    const { id: userId } = await prisma.user.create({
      data: { displayName: 'Host' },
    });
    const { eventId } = await moduleRef
      .get(EventCreationService)
      .create({ shareVoteToChat: true, ...input }, userId);
    const slots = await prisma.eventTimeSlot.findMany({
      where: { eventId },
      orderBy: { index: 'asc' },
    });
    const slotIds = slots.map((slot) => slot.id);

    const voteService = moduleRef.get(VoteService);
    await voteService.updateStagedVotes(eventId, userId, {
      addSlotIds: slotIds,
      removeSlotIds: [],
      voteMode: VoteMode.AVAILABLE,
    });
    await voteService.commitStagedVotes(eventId, userId);
    await moduleRef
      .get(ConfirmationService)
      .confirmEventTime(eventId, userId, { slotIds });

    const event = await moduleRef
      .get(EventRepository)
      .findOneWithDetails(eventId);
    return {
      slots,
      slotIds,
      voteCount: await prisma.eventVote.count({ where: { eventId } }),
      detail: moduleRef.get(EventMapperService).mapEventToDetail(event!),
    };
  }

  it('confirms sparse dates of a timed event', async () => {
    const { slotIds, voteCount, detail } = await runLifecycle({
      dates: ['2027-08-07', '2027-08-14'],
      startTime: '09:00',
      endTime: '09:30',
    });

    expect(voteCount).toBe(4);
    expect(detail.schedule.slotUnit).toBe(EventSlotUnit.TIME);
    expect(detail.confirmedSelections).toEqual([
      {
        kind: 'ONE_TIME_RANGE',
        startTime: new Date('2027-08-07T09:00:00.000Z'),
        endTime: new Date('2027-08-07T09:30:00.000Z'),
        slotIds: slotIds.slice(0, 2),
      },
      {
        kind: 'ONE_TIME_RANGE',
        startTime: new Date('2027-08-14T09:00:00.000Z'),
        endTime: new Date('2027-08-14T09:30:00.000Z'),
        slotIds: slotIds.slice(2),
      },
    ]);
  });

  it('confirms whole days of an all-day event', async () => {
    const { slots, slotIds, voteCount, detail } = await runLifecycle({
      dates: ['2027-07-31', '2027-08-01', '2027-08-07'],
      slotUnit: EventSlotUnit.DAY,
    });

    expect(slots.map((slot) => [slot.startMinute, slot.endMinute])).toEqual([
      [0, 1440],
      [0, 1440],
      [0, 1440],
    ]);
    expect(voteCount).toBe(3);
    expect(detail.schedule.slotUnit).toBe(EventSlotUnit.DAY);
    expect(detail.capabilities.supportsCalendarConflict).toBe(false);
    expect(detail.confirmedSelections).toEqual([
      {
        kind: 'DATE_RANGE',
        startDate: day('2027-07-31'),
        endDate: day('2027-08-01'),
        slotIds: slotIds.slice(0, 2),
      },
      {
        kind: 'DATE_RANGE',
        startDate: day('2027-08-07'),
        endDate: day('2027-08-07'),
        slotIds: slotIds.slice(2),
      },
    ]);
  });
});
