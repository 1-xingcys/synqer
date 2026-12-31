import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { EventSlotUnit, EventType, EventVoteMode, Weekday } from '@prisma/client';
import { EventCreationService } from './event-creation.service';
import { EventRepository } from '../repositories/event.repository';
import { TimeSlotService } from '../../shared/services/time-slot.service';

describe('EventCreationService', () => {
  let service: EventCreationService;
  let eventRepository: jest.Mocked<EventRepository>;
  let timeSlotService: jest.Mocked<TimeSlotService>;

  const mockEventRepository = {
    createWithSlotsAndParticipants: jest.fn(),
    createRecurringWithSlotsAndParticipants: jest.fn(),
  };

  const mockTimeSlotService = {
    parseTimeToMinutes: jest.fn(),
    generateTimeSlots: jest.fn(),
    generateAllDaySlots: jest.fn(),
    generateRecurringTimeSlots: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventCreationService,
        { provide: EventRepository, useValue: mockEventRepository },
        { provide: TimeSlotService, useValue: mockTimeSlotService },
      ],
    }).compile();

    service = module.get<EventCreationService>(EventCreationService);
    eventRepository = module.get(EventRepository);
    timeSlotService = module.get(TimeSlotService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const validDto = {
      title: 'Test Event',
      description: 'Test Description',
      startDate: '2024-12-25',
      endDate: '2024-12-25',
      startTime: '09:00',
      endTime: '18:00',
      slotDurationMin: 15,
      timeZone: 'Asia/Taipei',
      shareVoteToChat: true,
    };

    const mockSlots = [
      { date: new Date('2024-12-25'), startMinute: 540, endMinute: 555 },
      { date: new Date('2024-12-25'), startMinute: 555, endMinute: 570 },
    ];

    beforeEach(() => {
      mockTimeSlotService.parseTimeToMinutes.mockImplementation((time: string) => {
        const [hours, minutes] = time.split(':').map(Number);
        return hours * 60 + minutes;
      });
      mockTimeSlotService.generateTimeSlots.mockReturnValue(mockSlots);
      mockTimeSlotService.generateRecurringTimeSlots.mockReturnValue([
        {
          weekday: Weekday.MONDAY,
          startMinute: 540,
          endMinute: 555,
        },
      ]);
    });

    it('should create an event successfully', async () => {
      const userId = 'user-123';
      const mockResult = {
        event: { id: 'event-123', title: 'Test Event', lineGroupId: null },
        creatorLineUserId: undefined,
      };

      mockEventRepository.createWithSlotsAndParticipants.mockResolvedValue(mockResult);

      const result = await service.create(validDto, userId);

      expect(timeSlotService.parseTimeToMinutes).toHaveBeenCalledWith('09:00');
      expect(timeSlotService.generateTimeSlots).toHaveBeenCalled();
      expect(eventRepository.createWithSlotsAndParticipants).toHaveBeenCalled();
      expect(result).toEqual({
        eventId: 'event-123',
      });
    });

    describe('all-day events', () => {
      const allDayDto = {
        dates: ['2027-08-01', '2027-08-07'],
        slotUnit: EventSlotUnit.DAY,
        shareVoteToChat: true,
      };

      it('stores the whole day without a time window', async () => {
        const slots = [
          { date: new Date('2027-08-01'), startMinute: 0, endMinute: 1440 },
        ];
        mockTimeSlotService.generateAllDaySlots.mockReturnValue(slots);
        mockEventRepository.createWithSlotsAndParticipants.mockResolvedValue({
          event: { id: 'event-123' },
        });

        await service.create(allDayDto, 'user-123');

        expect(timeSlotService.generateTimeSlots).not.toHaveBeenCalled();
        expect(
          eventRepository.createWithSlotsAndParticipants,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            slotUnit: EventSlotUnit.DAY,
            startMinuteOfDay: 0,
            endMinuteOfDay: 1440,
          }),
          slots,
          [],
          'user-123',
        );
      });

      it.each([
        ['a start time', { startTime: '09:00' }],
        ['an end time', { endTime: '18:00' }],
        [
          'a recurring schedule',
          { type: EventType.RECURRING, weekdays: [Weekday.MONDAY] },
        ],
      ])('rejects %s', async (_, extra) => {
        await expect(
          service.create({ ...allDayDto, ...extra }),
        ).rejects.toThrow(BadRequestException);
      });
    });

    it('requires times for a timed event', async () => {
      await expect(
        service.create({ dates: ['2027-08-01'], shareVoteToChat: true }),
      ).rejects.toThrow('Start time and end time are required');
    });

    it('should persist null votingDeadline when deadline is not set', async () => {
      const mockResult = {
        event: { id: 'event-123', title: 'Test Event', lineGroupId: null },
        creatorLineUserId: undefined,
      };

      mockEventRepository.createWithSlotsAndParticipants.mockResolvedValue(mockResult);

      await service.create(validDto, 'user-123');

      expect(eventRepository.createWithSlotsAndParticipants).toHaveBeenCalledWith(
        expect.objectContaining({
          votingDeadline: null,
        }),
        expect.any(Array),
        expect.any(Array),
        'user-123',
      );
    });

    it('should fall back to the default view preferences when they are not supplied', async () => {
      const mockResult = {
        event: { id: 'event-123', title: 'Test Event', lineGroupId: null },
        creatorLineUserId: undefined,
      };

      mockEventRepository.createWithSlotsAndParticipants.mockResolvedValue(mockResult);

      await service.create(validDto, 'user-123');

      expect(eventRepository.createWithSlotsAndParticipants).toHaveBeenCalledWith(
        expect.objectContaining({
          defaultGranularityMin: 30,
          defaultVoteMode: EventVoteMode.AVAILABLE,
        }),
        expect.any(Array),
        expect.any(Array),
        'user-123',
      );
    });

    it('should persist the view preferences chosen by the host', async () => {
      const mockResult = {
        event: { id: 'event-123', title: 'Test Event', lineGroupId: null },
        creatorLineUserId: undefined,
      };

      mockEventRepository.createWithSlotsAndParticipants.mockResolvedValue(mockResult);

      await service.create(
        {
          ...validDto,
          defaultGranularityMin: 60,
          defaultVoteMode: EventVoteMode.UNAVAILABLE,
          shareVoteToChat: false,
        },
        'user-123',
      );

      expect(eventRepository.createWithSlotsAndParticipants).toHaveBeenCalledWith(
        expect.objectContaining({
          defaultGranularityMin: 60,
          defaultVoteMode: EventVoteMode.UNAVAILABLE,
          shareVoteToChat: false,
        }),
        expect.any(Array),
        expect.any(Array),
        'user-123',
      );
    });

    it('should create an event without user ID', async () => {
      const mockResult = {
        event: { id: 'event-456', title: 'Test Event', lineGroupId: null },
        creatorLineUserId: undefined,
      };

      mockEventRepository.createWithSlotsAndParticipants.mockResolvedValue(mockResult);

      const result = await service.create(validDto);

      expect(result).toEqual({
        eventId: 'event-456',
      });
    });

    it('should handle 24:00 as end time', async () => {
      const dtoWith24 = { ...validDto, endTime: '24:00' };
      const mockResult = {
        event: { id: 'event-123', title: 'Test Event', lineGroupId: null },
        creatorLineUserId: undefined,
      };

      mockEventRepository.createWithSlotsAndParticipants.mockResolvedValue(mockResult);

      await service.create(dtoWith24);

      // 24:00 should be treated as 1440 minutes
      expect(timeSlotService.generateTimeSlots).toHaveBeenCalledWith(
        [new Date('2024-12-25')],
        540, // startMinuteOfDay
        1440, // endMinuteOfDay (24:00)
        15,
      );
    });

    it('should deduplicate expectedLineUserIds', async () => {
      const dtoWithDuplicates = {
        ...validDto,
        expectedLineUserIds: ['line-1', 'line-1', 'line-2', 'line-2'],
      };
      const mockResult = {
        event: { id: 'event-123', title: 'Test Event', lineGroupId: null },
        creatorLineUserId: undefined,
      };

      mockEventRepository.createWithSlotsAndParticipants.mockResolvedValue(mockResult);

      await service.create(dtoWithDuplicates, 'user-123');

      expect(eventRepository.createWithSlotsAndParticipants).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Array),
        [{ lineUserId: 'line-1' }, { lineUserId: 'line-2' }], // deduplicated
        'user-123',
      );
    });

    it('should throw BadRequestException when startDate is after endDate', async () => {
      const invalidDto = {
        ...validDto,
        startDate: '2024-12-26',
        endDate: '2024-12-25',
      };

      await expect(service.create(invalidDto)).rejects.toThrow(
        new BadRequestException('Start date must be before or equal to end date'),
      );
    });

    it('should throw BadRequestException when startTime is not before endTime', async () => {
      const invalidDto = {
        ...validDto,
        startTime: '18:00',
        endTime: '09:00',
      };

      await expect(service.create(invalidDto)).rejects.toThrow(
        new BadRequestException('Start time must be before end time'),
      );
    });

    it('should throw BadRequestException when startTime equals endTime', async () => {
      const invalidDto = {
        ...validDto,
        startTime: '09:00',
        endTime: '09:00',
      };

      await expect(service.create(invalidDto)).rejects.toThrow(
        new BadRequestException('Start time must be before end time'),
      );
    });

    it('should accept a votingDeadline after the event start time', async () => {
      // The deadline value is deliberately unconstrained so hosts can keep
      // voting open past the event start.
      const dtoWithDeadline = {
        ...validDto,
        votingDeadline: '2024-12-26T10:00:00Z', // after event start
      };
      const mockResult = {
        event: { id: 'event-123', title: 'Test Event', lineGroupId: null },
        creatorLineUserId: undefined,
      };

      mockEventRepository.createWithSlotsAndParticipants.mockResolvedValue(mockResult);

      const result = await service.create(dtoWithDeadline, 'user-123');

      expect(result.eventId).toBe('event-123');
      expect(
        mockEventRepository.createWithSlotsAndParticipants.mock.calls[0][0]
          .votingDeadline,
      ).toEqual(new Date('2024-12-26T10:00:00Z'));
    });

    it('should accept a votingDeadline in the past', async () => {
      const dtoWithPastDeadline = {
        ...validDto,
        votingDeadline: '2020-01-01T00:00:00Z',
      };
      const mockResult = {
        event: { id: 'event-123', title: 'Test Event', lineGroupId: null },
        creatorLineUserId: undefined,
      };

      mockEventRepository.createWithSlotsAndParticipants.mockResolvedValue(mockResult);

      const result = await service.create(dtoWithPastDeadline, 'user-123');

      expect(result.eventId).toBe('event-123');
    });

    it('should accept valid votingDeadline', async () => {
      const dtoWithValidDeadline = {
        ...validDto,
        votingDeadline: '2024-12-24T08:00:00Z', // before event start
      };
      const mockResult = {
        event: { id: 'event-123', title: 'Test Event', lineGroupId: null },
        creatorLineUserId: undefined,
      };

      mockEventRepository.createWithSlotsAndParticipants.mockResolvedValue(mockResult);

      const result = await service.create(dtoWithValidDeadline, 'user-123');

      expect(result.eventId).toBe('event-123');
    });

    it('should throw BadRequestException for invalid votingDeadline format', async () => {
      const dtoWithInvalidDeadline = {
        ...validDto,
        votingDeadline: 'invalid-date',
      };

      await expect(service.create(dtoWithInvalidDeadline)).rejects.toThrow(
        new BadRequestException('Invalid voting deadline'),
      );
    });

    it('should return eventId even when repository includes creatorLineUserId', async () => {
      const dtoWithLineIds = {
        ...validDto,
        expectedLineUserIds: ['line-creator', 'line-other'],
      };
      const mockResult = {
        event: { id: 'event-123', title: 'Test Event', lineGroupId: null },
        creatorLineUserId: 'line-creator',
      };

      mockEventRepository.createWithSlotsAndParticipants.mockResolvedValue(mockResult);

      const result = await service.create(dtoWithLineIds, 'user-123');

      expect(result).toEqual({
        eventId: 'event-123',
      });
    });

    describe('candidate dates', () => {
      const { startDate: _start, endDate: _end, ...dtoWithoutRange } = validDto;

      beforeEach(() => {
        mockEventRepository.createWithSlotsAndParticipants.mockResolvedValue({
          event: { id: 'event-123' },
          creatorLineUserId: undefined,
        });
      });

      const createdDates = () =>
        mockEventRepository.createWithSlotsAndParticipants.mock.calls[0][0].dates;

      it('should sort and deduplicate the given dates', async () => {
        await service.create({
          ...dtoWithoutRange,
          dates: ['2027-08-14', '2027-08-07', '2027-08-14'],
        });

        const expected = [new Date('2027-08-07'), new Date('2027-08-14')];
        expect(createdDates()).toEqual(expected);
        expect(timeSlotService.generateTimeSlots).toHaveBeenCalledWith(
          expected,
          540,
          1080,
          15,
        );
      });

      it('should prefer dates over a range sent alongside them', async () => {
        await service.create({ ...validDto, dates: ['2027-08-07'] });

        expect(createdDates()).toEqual([new Date('2027-08-07')]);
      });

      it('should expand a legacy range', async () => {
        await service.create({
          ...validDto,
          startDate: '2027-08-31',
          endDate: '2027-09-01',
        });

        expect(createdDates()).toEqual([
          new Date('2027-08-31'),
          new Date('2027-09-01'),
        ]);
      });

      it('should reject a day that does not exist', async () => {
        await expect(
          service.create({ ...dtoWithoutRange, dates: ['2027-02-30'] }),
        ).rejects.toThrow(new BadRequestException('Invalid candidate date'));
      });

      it('should reject a missing range when there are no dates', async () => {
        await expect(service.create(dtoWithoutRange)).rejects.toThrow(
          new BadRequestException('Candidate dates are required'),
        );
      });

      it('should accept a range of exactly 92 days', async () => {
        await service.create({
          ...validDto,
          startDate: '2027-07-01',
          endDate: '2027-09-30',
        });

        expect(createdDates()).toHaveLength(92);
      });

      it('should reject more than 92 days in either format', async () => {
        const error = new BadRequestException(
          'An event can have at most 92 candidate dates',
        );
        const dates = Array.from({ length: 93 }, (_, index) =>
          new Date(Date.UTC(2027, 6, 1 + index)).toISOString().slice(0, 10),
        );

        await expect(
          service.create({ ...dtoWithoutRange, dates }),
        ).rejects.toThrow(error);
        await expect(
          service.create({
            ...validDto,
            startDate: '2027-07-01',
            endDate: '2027-10-01',
          }),
        ).rejects.toThrow(error);
      });
    });

    it('should create a recurring event successfully', async () => {
      const recurringDto = {
        type: EventType.RECURRING,
        title: 'Recurring Event',
        description: 'Recurring Description',
        weekdays: [Weekday.FRIDAY, Weekday.MONDAY, Weekday.FRIDAY],
        startTime: '09:00',
        endTime: '18:00',
        slotDurationMin: 15,
        timeZone: 'Asia/Taipei',
        votingDeadline: '2024-12-24T08:00:00Z',
        shareVoteToChat: true,
      };
      const mockResult = {
        event: { id: 'event-recurring-123', title: 'Recurring Event' },
        creatorLineUserId: undefined,
      };

      mockEventRepository.createRecurringWithSlotsAndParticipants.mockResolvedValue(
        mockResult,
      );

      const result = await service.create(recurringDto, 'user-123');

      expect(
        timeSlotService.generateRecurringTimeSlots,
      ).toHaveBeenCalledWith(
        [Weekday.MONDAY, Weekday.FRIDAY],
        540,
        1080,
        15,
      );
      expect(
        eventRepository.createRecurringWithSlotsAndParticipants,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          type: EventType.RECURRING,
          weekdays: [Weekday.MONDAY, Weekday.FRIDAY],
        }),
        expect.any(Array),
        expect.any(Array),
        'user-123',
      );
      expect(result).toEqual({
        eventId: 'event-recurring-123',
      });
    });

    it('should reject recurring events without weekdays', async () => {
      const recurringDto = {
        type: EventType.RECURRING,
        title: 'Recurring Event',
        startTime: '09:00',
        endTime: '18:00',
        shareVoteToChat: true,
      };

      await expect(service.create(recurringDto)).rejects.toThrow(
        new BadRequestException(
          'Recurring events must include at least one weekday',
        ),
      );
    });
  });
});
