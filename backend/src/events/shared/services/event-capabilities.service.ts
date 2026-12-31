import { Injectable } from '@nestjs/common';
import { EventSlotUnit, EventType } from '@prisma/client';
import { EventCapabilities } from '../interfaces/event-contract.interface';

@Injectable()
export class EventCapabilitiesService {
  buildCapabilities(
    eventType: EventType,
    slotUnit: EventSlotUnit,
  ): EventCapabilities {
    const isOneTime = eventType === EventType.ONE_TIME;

    return {
      supportsCompletion: isOneTime,
      // Any overlap counts as a conflict, so a short meeting would block a whole day.
      supportsCalendarConflict: isOneTime && slotUnit === EventSlotUnit.TIME,
      supportsAddToCalendar: isOneTime,
    };
  }
}
