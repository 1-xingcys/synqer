import { EventSlotUnit, EventType } from '@prisma/client';
import { EventCapabilitiesService } from './event-capabilities.service';

describe('EventCapabilitiesService', () => {
  it.each([
    [EventType.ONE_TIME, EventSlotUnit.TIME, true, true, true],
    [EventType.ONE_TIME, EventSlotUnit.DAY, true, false, true],
    [EventType.RECURRING, EventSlotUnit.TIME, false, false, false],
    [EventType.RECURRING, EventSlotUnit.DAY, false, false, false],
  ])(
    '%s + %s',
    (
      type,
      slotUnit,
      supportsCompletion,
      supportsCalendarConflict,
      supportsAddToCalendar,
    ) => {
      expect(
        new EventCapabilitiesService().buildCapabilities(type, slotUnit),
      ).toEqual({
        supportsCompletion,
        supportsCalendarConflict,
        supportsAddToCalendar,
      });
    },
  );
});
