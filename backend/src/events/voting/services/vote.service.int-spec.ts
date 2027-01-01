import { TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service';
import { VoteRepository } from '../repositories/vote.repository';
import { TimeSlotRepository } from '../../shared/repositories/time-slot.repository';
import { VoteService } from './vote.service';
import { VoteMode } from '../dto/vote-event.dto';
import {
  createIntegrationModule,
  resetDatabase,
} from '../../../../test/integration/support/database';
import {
  holdNextCall,
  settledOrBlockedOnLock,
} from '../../../../test/integration/support/concurrency';
import {
  readVoterState,
  seedVotingEvent,
} from '../../../../test/integration/factories/voting.factory';

describe('VoteService (integration)', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let repository: VoteRepository;
  let service: VoteService;

  beforeAll(async () => {
    moduleRef = await createIntegrationModule([
      VoteRepository,
      TimeSlotRepository,
      VoteService,
    ]);
    prisma = moduleRef.get(PrismaService);
    repository = moduleRef.get(VoteRepository);
    service = moduleRef.get(VoteService);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  beforeEach(async () => {
    jest.restoreAllMocks();
    await resetDatabase(prisma);
  });

  const add = (slotId: string) => ({
    addSlotIds: [slotId],
    removeSlotIds: [],
    voteMode: VoteMode.AVAILABLE,
  });

  describe('updateStagedVotes racing updateStagedVotes', () => {
    it('keeps both slots when a PATCH arrives while another is mid-write', async () => {
      const { eventId, userId, slotIds } = await seedVotingEvent(prisma, {
        slotCount: 4,
      });
      const hold = holdNextCall(repository, 'findUserStagedVote');

      const first = service.updateStagedVotes(eventId, userId, add(slotIds[0]));
      await hold.reached;
      const second = service.updateStagedVotes(
        eventId,
        userId,
        add(slotIds[1]),
      );
      const outcome = await settledOrBlockedOnLock(prisma, second);

      hold.release();
      await Promise.all([first, second]);

      expect(outcome).toBe('blocked');
      const state = await readVoterState(prisma, eventId, userId);
      expect(state.draft?.slotIds).toEqual([slotIds[0], slotIds[1]].sort());
    });

    it('keeps every slot from a burst of concurrent PATCHes', async () => {
      const { eventId, userId, slotIds } = await seedVotingEvent(prisma, {
        slotCount: 8,
      });

      await Promise.all(
        slotIds.map((slotId) =>
          service.updateStagedVotes(eventId, userId, add(slotId)),
        ),
      );

      const state = await readVoterState(prisma, eventId, userId);
      expect(state.draft?.slotIds).toEqual([...slotIds].sort());
    });
  });

  describe('switching modes during a first vote', () => {
    it('saves a vote that marks every slot unavailable', async () => {
      const { eventId, userId, slotIds } = await seedVotingEvent(prisma, {
        slotCount: 2,
      });

      await service.updateStagedVotes(eventId, userId, add(slotIds[0]));
      await service.updateStagedVotes(eventId, userId, {
        removeSlotIds: [slotIds[0]],
        voteMode: VoteMode.UNAVAILABLE,
      });
      await service.commitStagedVotes(eventId, userId);

      const state = await readVoterState(prisma, eventId, userId);
      expect(state.hasVoted).toBe(true);
      expect(state.committed).toEqual([]);
    });
  });

  describe('commitStagedVotes racing updateStagedVotes', () => {
    it('keeps a PATCH that lands while the commit is in flight', async () => {
      const { eventId, userId, slotIds } = await seedVotingEvent(prisma, {
        slotCount: 4,
        hasVoted: true,
        committed: [0],
        draft: { slotIds: [0, 1], baselineSlotIds: [0] },
      });
      const hold = holdNextCall(repository, 'findUserStagedVote');

      const commit = service.commitStagedVotes(eventId, userId);
      await hold.reached;
      const patch = service.updateStagedVotes(eventId, userId, add(slotIds[2]));
      const outcome = await settledOrBlockedOnLock(prisma, patch);

      hold.release();
      await Promise.all([commit, patch]);

      expect(outcome).toBe('blocked');
      const state = await readVoterState(prisma, eventId, userId);
      expect(state.committed).toEqual([slotIds[0], slotIds[1]].sort());
      expect(state.draft).toEqual({
        slotIds: [slotIds[0], slotIds[1], slotIds[2]].sort(),
        baselineSlotIds: [slotIds[0], slotIds[1]].sort(),
      });
    });

    it("bases a first-time voter's PATCH on the votes the commit just wrote", async () => {
      const { eventId, userId, slotIds } = await seedVotingEvent(prisma, {
        slotCount: 4,
        hasVoted: false,
        draft: { slotIds: [0, 1], baselineSlotIds: [] },
      });
      const hold = holdNextCall(repository, 'findUserStagedVote');

      const commit = service.commitStagedVotes(eventId, userId);
      await hold.reached;
      const patch = service.updateStagedVotes(eventId, userId, add(slotIds[2]));
      const outcome = await settledOrBlockedOnLock(prisma, patch);

      hold.release();
      await Promise.all([commit, patch]);

      expect(outcome).toBe('blocked');
      const state = await readVoterState(prisma, eventId, userId);
      expect(state.hasVoted).toBe(true);
      expect(state.committed).toEqual([slotIds[0], slotIds[1]].sort());
      expect(state.draft).toEqual({
        slotIds: [slotIds[0], slotIds[1], slotIds[2]].sort(),
        baselineSlotIds: [slotIds[0], slotIds[1]].sort(),
      });
    });
  });
});
