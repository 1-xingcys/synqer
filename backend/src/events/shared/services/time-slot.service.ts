import { Injectable } from '@nestjs/common';
import { Weekday } from '@prisma/client';

type OneTimeSlot = { date: Date; startMinute: number; endMinute: number };
type RecurringSlot = {
  weekday: Weekday;
  startMinute: number;
  endMinute: number;
};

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
    slotDurationMin: number,
  ): OneTimeSlot[] {
    const slots: OneTimeSlot[] = [];

    for (const date of dates) {
      let currentMinute = startMinuteOfDay;
      while (currentMinute < endMinuteOfDay) {
        const nextMinute = Math.min(
          currentMinute + slotDurationMin,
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

  generateRecurringTimeSlots(
    weekdays: Weekday[],
    startMinuteOfDay: number,
    endMinuteOfDay: number,
    slotDurationMin: number,
  ): RecurringSlot[] {
    const slots: RecurringSlot[] = [];

    for (const weekday of weekdays) {
      let currentMinute = startMinuteOfDay;

      while (currentMinute < endMinuteOfDay) {
        const nextMinute = Math.min(
          currentMinute + slotDurationMin,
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
