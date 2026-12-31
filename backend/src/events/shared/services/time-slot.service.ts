import { Injectable } from '@nestjs/common';
import { Weekday } from '@prisma/client';
import { SLOT_DURATION_MIN } from '../constants/time-slot.constants';

type OneTimeSlot = { date: Date; startMinute: number; endMinute: number };
type RecurringSlot = {
  weekday: Weekday;
  startMinute: number;
  endMinute: number;
};

const MINUTES_PER_DAY = 24 * 60;

/**
 * Slot generation (pure logic, no database access)
 */
@Injectable()
export class TimeSlotService {
  /**
   * Convert a time string to minutes of the day ("09:00" -> 540)
   */
  parseTimeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  /** Split the daily window of every candidate date into slots. */
  generateTimeSlots(
    dates: Date[],
    startMinuteOfDay: number,
    endMinuteOfDay: number,
  ): OneTimeSlot[] {
    const slots: OneTimeSlot[] = [];

    for (const date of dates) {
      let currentMinute = startMinuteOfDay;
      while (currentMinute < endMinuteOfDay) {
        const nextMinute = Math.min(
          currentMinute + SLOT_DURATION_MIN,
          endMinuteOfDay,
        );
        slots.push({
          date: new Date(date),
          startMinute: currentMinute,
          endMinute: nextMinute,
        });
        currentMinute = nextMinute;
      }
    }

    return slots;
  }

  /** One slot covering each candidate date. */
  generateAllDaySlots(dates: Date[]): OneTimeSlot[] {
    return dates.map((date) => ({
      date: new Date(date),
      startMinute: 0,
      endMinute: MINUTES_PER_DAY,
    }));
  }

  generateRecurringTimeSlots(
    weekdays: Weekday[],
    startMinuteOfDay: number,
    endMinuteOfDay: number,
  ): RecurringSlot[] {
    const slots: RecurringSlot[] = [];

    for (const weekday of weekdays) {
      let currentMinute = startMinuteOfDay;

      while (currentMinute < endMinuteOfDay) {
        const nextMinute = Math.min(
          currentMinute + SLOT_DURATION_MIN,
          endMinuteOfDay,
        );
        slots.push({
          weekday,
          startMinute: currentMinute,
          endMinute: nextMinute,
        });
        currentMinute = nextMinute;
      }
    }

    return slots;
  }
}
