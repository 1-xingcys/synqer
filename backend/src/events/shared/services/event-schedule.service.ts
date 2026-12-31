import { Injectable } from '@nestjs/common';
import { EventSlotUnit, EventType, Weekday } from '@prisma/client';
import { EventScheduleSummary } from '../interfaces/event-contract.interface';
import { expandDateRange } from '../utils/candidate-dates';

export type OneTimeScheduleRecord = {
  dates: Date[];
  startDate: Date;
  endDate: Date;
  startMinuteOfDay: number;
  endMinuteOfDay: number;
  slotDurationMin: number;
};

export type RecurringScheduleRecord = {
  weekdays: Weekday[];
  startMinuteOfDay: number;
  endMinuteOfDay: number;
  slotDurationMin: number;
};

export type EventScheduleSource = {
  type: EventType;
  slotUnit: EventSlotUnit;
  oneTimeSchedule?: OneTimeScheduleRecord | null;
  recurringSchedule?: RecurringScheduleRecord | null;
};

@Injectable()
export class EventScheduleService {
  resolveSchedule(event: EventScheduleSource): EventScheduleSummary {
    if (event.type === EventType.RECURRING && event.recurringSchedule) {
      return {
        type: EventType.RECURRING,
        slotUnit: event.slotUnit,
        weekdays: event.recurringSchedule.weekdays,
        startMinuteOfDay: event.recurringSchedule.startMinuteOfDay,
        endMinuteOfDay: event.recurringSchedule.endMinuteOfDay,
        slotDurationMin: event.recurringSchedule.slotDurationMin,
      };
    }

    if (!event.oneTimeSchedule) {
      throw new Error('One-time event is missing oneTimeSchedule');
    }

    const { dates, startDate, endDate } = event.oneTimeSchedule;

    return {
      type: EventType.ONE_TIME,
      slotUnit: event.slotUnit,
      // Rows written by a backend older than the dates column have none.
      dates: dates.length > 0 ? dates : expandDateRange(startDate, endDate),
      startDate,
      endDate,
      startMinuteOfDay: event.oneTimeSchedule.startMinuteOfDay,
      endMinuteOfDay: event.oneTimeSchedule.endMinuteOfDay,
      slotDurationMin: event.oneTimeSchedule.slotDurationMin,
    };
  }

  getCalendarRange(event: EventScheduleSource) {
    const schedule = this.resolveSchedule(event);

    if (schedule.type !== EventType.ONE_TIME || !schedule.startDate) {
      return null;
    }

    const endDate = schedule.endDate ?? schedule.startDate;

    return {
      timeMin: schedule.startDate,
      timeMax: new Date(endDate.getTime() + 24 * 60 * 60 * 1000),
    };
  }
}
