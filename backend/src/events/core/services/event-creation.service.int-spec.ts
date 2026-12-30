import { readFileSync } from 'node:fs';
import path from 'node:path';
import { TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service';
import { EventScheduleService } from '../../shared/services/event-schedule.service';
import { TimeSlotService } from '../../shared/services/time-slot.service';
import { EventRepository } from '../repositories/event.repository';
import { EventCreationService } from './event-creation.service';
import {
  createIntegrationModule,
  resetDatabase,
} from '../../../../test/integration/support/database';

const MIGRATIONS_DIR = path.resolve(__dirname, '../../../../prisma/migrations');
const BACKFILLS = [
  '20261231120000_add_one_time_schedule_dates',
  '20261231130000_backfill_schedule_dates',
];

const isoDays = (dates: Array<Date | null>) =>
  dates.map((date) => date?.toISOString().slice(0, 10));

describe('EventCreationService (integration)', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let service: EventCreationService;
  let repository: EventRepository;
  let scheduleService: EventScheduleService;

  beforeAll(async () => {
    moduleRef = await createIntegrationModule([
      EventRepository,
      TimeSlotService,
      EventScheduleService,
      EventCreationService,
    ]);
    prisma = moduleRef.get(PrismaService);
    service = moduleRef.get(EventCreationService);
    repository = moduleRef.get(EventRepository);
    scheduleService = moduleRef.get(EventScheduleService);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  const base = { startTime: '09:00', endTime: '09:30', shareVoteToChat: true };

  async function readBack(eventId: string) {
    const event = await repository.findOneBasic(eventId);
    const slots = await prisma.eventTimeSlot.findMany({
      where: { eventId },
      orderBy: { index: 'asc' },
    });
    return { schedule: scheduleService.resolveSchedule(event!), slots };
  }

  it('creates slots only for the chosen dates', async () => {
    const { eventId } = await service.create({
      ...base,
      dates: ['2027-08-14', '2027-08-07'],
    });

    const { schedule, slots } = await readBack(eventId);

    expect(isoDays(schedule.dates!)).toEqual(['2027-08-07', '2027-08-14']);
    expect(isoDays([schedule.startDate!, schedule.endDate!])).toEqual([
      '2027-08-07',
      '2027-08-14',
    ]);
    expect(isoDays(slots.map((slot) => slot.axisDate))).toEqual([
      '2027-08-07',
      '2027-08-07',
      '2027-08-14',
      '2027-08-14',
    ]);
  });

  it('keeps creating every day of a legacy range', async () => {
    const { eventId } = await service.create({
      ...base,
      startDate: '2027-08-31',
      endDate: '2027-09-02',
    });

    const { schedule, slots } = await readBack(eventId);

    expect(isoDays(schedule.dates!)).toEqual([
      '2027-08-31',
      '2027-09-01',
      '2027-09-02',
    ]);
    expect(slots).toHaveLength(6);
  });

  it.each(BACKFILLS)(
    '%s backfills only the rows without dates',
    async (name) => {
      const legacy = await service.create({
        ...base,
        startDate: '2027-08-31',
        endDate: '2027-09-01',
      });
      const sparse = await service.create({
        ...base,
        dates: ['2027-08-07', '2027-08-14'],
      });
      await prisma.oneTimeEventSchedule.update({
        where: { eventId: legacy.eventId },
        data: { dates: [] },
      });

      const migration = readFileSync(
        path.join(MIGRATIONS_DIR, name, 'migration.sql'),
        'utf8',
      );
      await prisma.$executeRawUnsafe(
        migration.slice(migration.indexOf('UPDATE "OneTimeEventSchedule"')),
      );

      const readDates = async (eventId: string) =>
        isoDays(
          (
            await prisma.oneTimeEventSchedule.findUniqueOrThrow({
              where: { eventId },
            })
          ).dates,
        );
      expect(await readDates(legacy.eventId)).toEqual([
        '2027-08-31',
        '2027-09-01',
      ]);
      expect(await readDates(sparse.eventId)).toEqual([
        '2027-08-07',
        '2027-08-14',
      ]);
    },
  );
});
