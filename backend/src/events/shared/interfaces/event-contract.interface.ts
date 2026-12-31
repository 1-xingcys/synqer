import { EventSlotUnit, EventType, Weekday } from '@prisma/client';

export interface EventCapabilities {
  supportsCompletion: boolean;
  supportsCalendarConflict: boolean;
  supportsAddToCalendar: boolean;
}

export interface EventScheduleSummary {
  type: EventType;
  slotUnit: EventSlotUnit;
  startMinuteOfDay: number;
  endMinuteOfDay: number;
  slotDurationMin: number;
  startDate?: Date;
  endDate?: Date;
  dates?: Date[];
  weekdays?: Weekday[];
}
