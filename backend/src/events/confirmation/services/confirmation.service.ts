import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfirmationRepository } from '../repositories/confirmation.repository';
import {
  ConfirmEventTimeDto,
  UpdateStagedConfirmationDto,
} from '../dto/confirm-event-time.dto';
import { EventStatusService } from '../../shared/services/event-status.service';
import { EventAuthorizationService } from '../../shared/services/event-authorization.service';
import { TimeSlotRepository } from '../../shared/repositories/time-slot.repository';

/**
 * Event time confirmation service (business logic layer)
 */
@Injectable()
export class ConfirmationService {
  constructor(
    private confirmationRepository: ConfirmationRepository,
    private eventStatusService: EventStatusService,
    private eventAuthorizationService: EventAuthorizationService,
    private timeSlotRepository: TimeSlotRepository,
  ) {}

  /**
   * Confirm the event time (owner only)
   */
  async confirmEventTime(
    eventId: string,
    userId: string,
    dto: ConfirmEventTimeDto,
  ) {
    await this.eventAuthorizationService.verifyOwner(eventId, userId);

    // Deduplicate slotIds
    const uniqueSlotIds = [...new Set(dto.slotIds)];

    // Check every slotId belongs to this event
    const slots = await this.confirmationRepository.findSlotsByIdsAndEventId(
      eventId,
      uniqueSlotIds,
    );

    if (slots.length !== uniqueSlotIds.length) {
      throw new BadRequestException(
        'Some slot IDs are invalid or do not belong to this event',
      );
    }

    await this.confirmationRepository.runInConfirmationLock(eventId, (tx) =>
      this.confirmationRepository.replaceConfirmedSlots(
        eventId,
        uniqueSlotIds,
        tx,
      ),
    );

    // Read back what was actually stored
    const updatedEvent =
      await this.confirmationRepository.findEventWithConfirmedSlots(eventId);

    // Defensive: verifyOwner has already checked the event exists
    if (!updatedEvent) {
      throw new BadRequestException('Event not found');
    }

    return {
      id: updatedEvent.id,
      confirmedSlotIds: updatedEvent.confirmedTimeSlots.map((s) => s.slotId),
      status: this.eventStatusService.computeEventStatus({
        eventType: updatedEvent.type,
        votingDeadline: updatedEvent.votingDeadline,
        timeZone: updatedEvent.timeZone,
        confirmedTimeSlots: updatedEvent.confirmedTimeSlots,
      }),
    };
  }

  /**
   * Update the staged confirmation draft incrementally
   */
  async updateStagedConfirmation(
    eventId: string,
    userId: string,
    dto: UpdateStagedConfirmationDto,
  ) {
    await this.eventAuthorizationService.verifyOwner(eventId, userId);

    const { addSlotIds = [], removeSlotIds = [] } = dto;
    const allSlotIds = await this.timeSlotRepository.findIdsByEventId(eventId);

    if (addSlotIds.length === 0 && removeSlotIds.length === 0) {
      const existing =
        await this.confirmationRepository.findStagedConfirmation(eventId);
      return {
        success: true,
        stagedSlotCount: existing?.slotIds.length ?? 0,
      };
    }

    const uniqueAddSlotIds = [...new Set(addSlotIds)];
    const uniqueRemoveSlotIds = [...new Set(removeSlotIds)];
    this.validateSlotIdsBelongToEvent(allSlotIds, [
      ...uniqueAddSlotIds,
      ...uniqueRemoveSlotIds,
    ]);

    // The draft is read, changed and written back whole, so overlapping
    // requests would otherwise overwrite each other's slots.
    return this.confirmationRepository.runInConfirmationLock(
      eventId,
      async (tx) => {
        const existing =
          await this.confirmationRepository.findStagedConfirmation(eventId, tx);

        let baseSlotIds: string[];
        let baselineSlotIds: string[];

        if (existing) {
          baseSlotIds = this.toCanonicalSlotIds(allSlotIds, existing.slotIds);
          baselineSlotIds = this.toCanonicalSlotIds(
            allSlotIds,
            existing.baselineSlotIds,
          );
        } else {
          const confirmedSlotIds =
            await this.confirmationRepository.findConfirmedSlotIds(eventId, tx);
          baselineSlotIds = this.toCanonicalSlotIds(
            allSlotIds,
            confirmedSlotIds,
          );
          baseSlotIds = [...baselineSlotIds];
        }

        const nextSlotIds = new Set(baseSlotIds);
        uniqueAddSlotIds.forEach((slotId) => nextSlotIds.add(slotId));
        uniqueRemoveSlotIds.forEach((slotId) => nextSlotIds.delete(slotId));

        const nextCanonicalSlotIds = this.toCanonicalSlotIds(
          allSlotIds,
          nextSlotIds,
        );

        if (this.areSameSlotIds(nextCanonicalSlotIds, baselineSlotIds)) {
          if (existing) {
            await this.confirmationRepository.deleteStagedConfirmation(
              eventId,
              tx,
            );
          }
          return {
            success: true,
            stagedSlotCount: 0,
          };
        }

        await this.confirmationRepository.upsertStagedConfirmation(
          eventId,
          nextCanonicalSlotIds,
          baselineSlotIds,
          tx,
        );

        return {
          success: true,
          stagedSlotCount: nextCanonicalSlotIds.length,
        };
      },
    );
  }

  /**
   * Commit the staged confirmation draft into the confirmed time
   */
  async commitStagedConfirmation(eventId: string, userId: string) {
    await this.eventAuthorizationService.verifyOwner(eventId, userId);

    const allSlotIds = await this.timeSlotRepository.findIdsByEventId(eventId);
    await this.confirmationRepository.runInConfirmationLock(
      eventId,
      async (tx) => {
        const staged = await this.confirmationRepository.findStagedConfirmation(
          eventId,
          tx,
        );

        if (!staged) {
          throw new BadRequestException('尚無暫存活動時間可提交');
        }

        const uniqueSlotIds = [...new Set(staged.slotIds)];
        this.validateSlotIdsBelongToEvent(allSlotIds, uniqueSlotIds);

        await this.confirmationRepository.commitStagedConfirmation(
          eventId,
          uniqueSlotIds,
          tx,
        );
      },
    );

    const updatedEvent =
      await this.confirmationRepository.findEventWithConfirmedSlots(eventId);

    if (!updatedEvent) {
      throw new BadRequestException('Event not found');
    }

    return {
      id: updatedEvent.id,
      confirmedSlotIds: updatedEvent.confirmedTimeSlots.map(
        (slot) => slot.slotId,
      ),
      status: this.eventStatusService.computeEventStatus({
        eventType: updatedEvent.type,
        votingDeadline: updatedEvent.votingDeadline,
        timeZone: updatedEvent.timeZone,
        confirmedTimeSlots: updatedEvent.confirmedTimeSlots,
      }),
    };
  }

  /**
   * Cancel the confirmed event time (owner only)
   */
  async cancelConfirmedTime(eventId: string, userId: string) {
    await this.eventAuthorizationService.verifyOwner(eventId, userId);

    await this.confirmationRepository.runInConfirmationLock(eventId, (tx) =>
      this.confirmationRepository.deleteAllConfirmedSlots(eventId, tx),
    );

    const updatedEvent =
      await this.confirmationRepository.findEventBasicInfo(eventId);

    if (!updatedEvent) {
      throw new BadRequestException('Event not found');
    }

    return {
      id: updatedEvent.id,
      status: this.eventStatusService.computeEventStatus({
        eventType: updatedEvent.type,
        votingDeadline: updatedEvent.votingDeadline,
        timeZone: updatedEvent.timeZone,
        confirmedTimeSlots: [],
      }),
    };
  }

  /**
   * Discard the staged confirmation draft
   */
  async discardStagedConfirmation(eventId: string, userId: string) {
    await this.eventAuthorizationService.verifyOwner(eventId, userId);
    await this.confirmationRepository.runInConfirmationLock(eventId, (tx) =>
      this.confirmationRepository.deleteStagedConfirmation(eventId, tx),
    );
    return { success: true };
  }

  private validateSlotIdsBelongToEvent(
    allSlotIds: string[],
    requestedSlotIds: string[],
  ) {
    const allSlotIdSet = new Set(allSlotIds);
    const invalidSlotIds = requestedSlotIds.filter(
      (slotId) => !allSlotIdSet.has(slotId),
    );

    if (invalidSlotIds.length > 0) {
      throw new BadRequestException(
        'Some slot IDs are invalid or do not belong to this event',
      );
    }
  }

  private toCanonicalSlotIds(allSlotIds: string[], slotIds: Iterable<string>) {
    const slotIdSet = new Set(slotIds);
    return allSlotIds.filter((slotId) => slotIdSet.has(slotId));
  }

  private areSameSlotIds(left: string[], right: string[]) {
    if (left.length !== right.length) return false;
    return left.every((slotId, index) => slotId === right[index]);
  }
}
