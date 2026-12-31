import { Injectable, BadRequestException } from '@nestjs/common';
import {
  EventSlotUnit,
  EventType,
  EventVoteMode,
  Weekday,
} from '@prisma/client';
import { CreateEventDto } from '../dto/create-event.dto';
import { TimeSlotService } from '../../shared/services/time-slot.service';
import { EventRepository } from '../repositories/event.repository';
import { DEFAULT_TIME_ZONE } from '../../../common/time';
import { DEFAULT_GRANULARITY_MIN } from '../../shared/constants/event-preference.constants';
import { MAX_CANDIDATE_DATES } from '../../shared/constants/event-validation.constants';
import {
  countCalendarDays,
  expandDateRange,
  parseCandidateDates,
} from '../../shared/utils/candidate-dates';

@Injectable()
export class EventCreationService {
  constructor(
    private eventRepository: EventRepository,
    private timeSlotService: TimeSlotService,
  ) {}

  /**
   * Create an event and handle all the related data
   */
  async create(createEventDto: CreateEventDto, userId?: string) {
    const {
      type = EventType.ONE_TIME,
      slotUnit = EventSlotUnit.TIME,
      title,
      description,
      dates,
      startDate,
      endDate,
      weekdays,
      startTime,
      endTime,
      slotDurationMin = 15,
      timeZone = DEFAULT_TIME_ZONE,
      defaultGranularityMin = DEFAULT_GRANULARITY_MIN,
      defaultVoteMode = EventVoteMode.AVAILABLE,
      shareVoteToChat,
      votingDeadline,
      lineGroupId,
      expectedLineUserIds,
    } = createEventDto;

    const uniqueLineUserIds = expectedLineUserIds?.length
      ? [...new Set(expectedLineUserIds)]
      : [];

    if (votingDeadline) {
      this.validateVotingDeadline(votingDeadline);
    }

    const { startMinuteOfDay, endMinuteOfDay } = this.resolveDayWindow({
      type,
      slotUnit,
      startTime,
      endTime,
    });
    const votingDeadlineObj = votingDeadline ? new Date(votingDeadline) : null;

    const participantData = uniqueLineUserIds.map((lineUserId) => ({
      lineUserId,
    }));

    if (type === EventType.RECURRING) {
      const result = await this.createRecurringEvent(
        {
          title,
          description,
          weekdays,
          startMinuteOfDay,
          endMinuteOfDay,
          slotDurationMin,
          timeZone,
          defaultGranularityMin,
          defaultVoteMode,
          shareVoteToChat,
          votingDeadlineObj,
          lineGroupId,
        },
        participantData,
        userId,
      );
      return { eventId: result.event.id };
    }

    const result = await this.createOneTimeEvent(
      {
        title,
        description,
        dates,
        startDate,
        endDate,
        slotUnit,
        startMinuteOfDay,
        endMinuteOfDay,
        slotDurationMin,
        timeZone,
        defaultGranularityMin,
        defaultVoteMode,
        shareVoteToChat,
        votingDeadlineObj,
        lineGroupId,
      },
      participantData,
      userId,
    );

    return { eventId: result.event.id };
  }

  private async createRecurringEvent(
    input: {
      title?: string;
      description?: string;
      weekdays?: Weekday[];
      startMinuteOfDay: number;
      endMinuteOfDay: number;
      slotDurationMin: number;
      timeZone: string;
      defaultGranularityMin: number;
      defaultVoteMode: EventVoteMode;
      shareVoteToChat: boolean;
      votingDeadlineObj: Date | null;
      lineGroupId?: string;
    },
    participantData: Array<{ lineUserId: string }>,
    userId?: string,
  ) {
    this.validateRecurringWeekdays(input.weekdays);

    const normalizedWeekdays = this.normalizeWeekdays(input.weekdays!);
    const slots = this.timeSlotService.generateRecurringTimeSlots(
      normalizedWeekdays,
      input.startMinuteOfDay,
      input.endMinuteOfDay,
      input.slotDurationMin,
    );

    return this.eventRepository.createRecurringWithSlotsAndParticipants(
      {
        title: input.title,
        description: input.description,
        type: EventType.RECURRING,
        ownerId: userId || null,
        startMinuteOfDay: input.startMinuteOfDay,
        endMinuteOfDay: input.endMinuteOfDay,
        slotDurationMin: input.slotDurationMin,
        timeZone: input.timeZone,
        defaultGranularityMin: input.defaultGranularityMin,
        defaultVoteMode: input.defaultVoteMode,
        shareVoteToChat: input.shareVoteToChat,
        votingDeadline: input.votingDeadlineObj,
        lineGroupId: input.lineGroupId || null,
        weekdays: normalizedWeekdays,
      },
      slots,
      participantData,
      userId,
    );
  }

  private async createOneTimeEvent(
    input: {
      title?: string;
      description?: string;
      dates?: string[];
      startDate?: string;
      endDate?: string;
      slotUnit: EventSlotUnit;
      startMinuteOfDay: number;
      endMinuteOfDay: number;
      slotDurationMin: number;
      timeZone: string;
      defaultGranularityMin: number;
      defaultVoteMode: EventVoteMode;
      shareVoteToChat: boolean;
      votingDeadlineObj: Date | null;
      lineGroupId?: string;
    },
    participantData: Array<{ lineUserId: string }>,
    userId?: string,
  ) {
    const dates = this.resolveCandidateDates(input);
    const slots =
      input.slotUnit === EventSlotUnit.DAY
        ? this.timeSlotService.generateAllDaySlots(dates)
        : this.timeSlotService.generateTimeSlots(
            dates,
            input.startMinuteOfDay,
            input.endMinuteOfDay,
            input.slotDurationMin,
          );

    return this.eventRepository.createWithSlotsAndParticipants(
      {
        title: input.title,
        description: input.description,
        type: EventType.ONE_TIME,
        ownerId: userId || null,
        dates,
        slotUnit: input.slotUnit,
        startMinuteOfDay: input.startMinuteOfDay,
        endMinuteOfDay: input.endMinuteOfDay,
        slotDurationMin: input.slotDurationMin,
        timeZone: input.timeZone,
        defaultGranularityMin: input.defaultGranularityMin,
        defaultVoteMode: input.defaultVoteMode,
        shareVoteToChat: input.shareVoteToChat,
        votingDeadline: input.votingDeadlineObj,
        lineGroupId: input.lineGroupId || null,
      },
      slots,
      participantData,
      userId,
    );
  }

  /** Normalize either input format to unique ascending candidate days. */
  private resolveCandidateDates(input: {
    dates?: string[];
    startDate?: string;
    endDate?: string;
  }): Date[] {
    if (input.dates) {
      const dates = parseCandidateDates(input.dates);
      if (!dates) {
        throw new BadRequestException('Invalid candidate date');
      }
      this.assertCandidateDateCount(dates.length);
      return dates;
    }

    if (!input.startDate || !input.endDate) {
      throw new BadRequestException('Candidate dates are required');
    }

    const start = new Date(input.startDate);
    const end = new Date(input.endDate);
    if (start > end) {
      throw new BadRequestException(
        'Start date must be before or equal to end date',
      );
    }

    // Count first so an oversized range is never expanded.
    this.assertCandidateDateCount(countCalendarDays(start, end));
    return expandDateRange(start, end);
  }

  private assertCandidateDateCount(count: number) {
    if (count === 0) {
      throw new BadRequestException('Candidate dates are required');
    }
    if (count > MAX_CANDIDATE_DATES) {
      throw new BadRequestException(
        `An event can have at most ${MAX_CANDIDATE_DATES} candidate dates`,
      );
    }
  }

  /** Resolve the daily window; all-day events always span the whole day. */
  private resolveDayWindow(input: {
    type: EventType;
    slotUnit: EventSlotUnit;
    startTime?: string;
    endTime?: string;
  }) {
    const { type, slotUnit, startTime, endTime } = input;

    if (slotUnit === EventSlotUnit.DAY) {
      if (type === EventType.RECURRING) {
        throw new BadRequestException('Recurring events cannot be all-day');
      }
      if (startTime != null || endTime != null) {
        throw new BadRequestException(
          'All-day events do not take a start or end time',
        );
      }
      return { startMinuteOfDay: 0, endMinuteOfDay: 24 * 60 };
    }

    if (!startTime || !endTime) {
      throw new BadRequestException('Start time and end time are required');
    }

    const startMinuteOfDay = this.timeSlotService.parseTimeToMinutes(startTime);
    // Handle "24:00" as end of day
    const endMinuteOfDay =
      endTime === '24:00'
        ? 24 * 60
        : this.timeSlotService.parseTimeToMinutes(endTime);
    if (startMinuteOfDay >= endMinuteOfDay) {
      throw new BadRequestException('Start time must be before end time');
    }
    return { startMinuteOfDay, endMinuteOfDay };
  }

  private validateRecurringWeekdays(weekdays?: Weekday[]) {
    if (!weekdays || weekdays.length === 0) {
      throw new BadRequestException(
        'Recurring events must include at least one weekday',
      );
    }

    if (weekdays.length > 7) {
      throw new BadRequestException(
        'Recurring events can include at most seven weekdays',
      );
    }
  }

  /**
   * Validate the voting deadline: only the format is checked.
   */
  private validateVotingDeadline(votingDeadline: string) {
    const deadline = new Date(votingDeadline);
    if (isNaN(deadline.getTime())) {
      throw new BadRequestException('Invalid voting deadline');
    }
  }

  private normalizeWeekdays(weekdays: Weekday[]) {
    const weekdayOrder: Weekday[] = [
      Weekday.MONDAY,
      Weekday.TUESDAY,
      Weekday.WEDNESDAY,
      Weekday.THURSDAY,
      Weekday.FRIDAY,
      Weekday.SATURDAY,
      Weekday.SUNDAY,
    ];

    const deduped = [...new Set(weekdays)];
    return weekdayOrder.filter((weekday) => deduped.includes(weekday));
  }
}
