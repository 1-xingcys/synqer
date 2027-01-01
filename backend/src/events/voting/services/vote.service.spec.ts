import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { VoteService } from './vote.service';
import { VoteRepository } from '../repositories/vote.repository';
import { TimeSlotRepository } from '../../shared/repositories/time-slot.repository';
import { VoteMode } from '../dto/vote-event.dto';

/**
 * Stands in for the transaction client the lock hands to its callback, so the
 * assertions below can show which reads and writes happen inside the critical
 * section.
 */
const mockTransactionClient = {} as unknown as Prisma.TransactionClient;

describe('VoteService', () => {
  let service: VoteService;
  let voteRepository: jest.Mocked<VoteRepository>;

  const mockVoteRepository = {
    findEventVotingInfo: jest.fn(),
    findParticipantVoteStatus: jest.fn(),
    findUserCommittedSlotIds: jest.fn(),
    findUserStagedVote: jest.fn(),
    upsertStagedVote: jest.fn(),
    deleteStagedVote: jest.fn(),
    commitStagedVotes: jest.fn(),
    runInStagedVoteLock: jest.fn(
      async (
        _eventId: string,
        _userId: string,
        fn: (tx: Prisma.TransactionClient) => Promise<unknown>,
      ) => fn(mockTransactionClient),
    ),
  };

  const mockTimeSlotRepository = {
    findIdsByEventId: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VoteService,
        { provide: VoteRepository, useValue: mockVoteRepository },
        { provide: TimeSlotRepository, useValue: mockTimeSlotRepository },
      ],
    }).compile();

    service = module.get<VoteService>(VoteService);
    voteRepository = module.get(VoteRepository);

    jest.clearAllMocks();
    mockVoteRepository.findParticipantVoteStatus.mockResolvedValue({
      hasVoted: false,
    });
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe.each([
    {
      method: 'updateStagedVotes',
      call: () =>
        service.updateStagedVotes('event-123', 'user-123', {
          addSlotIds: ['slot-1'],
        }),
    },
    {
      method: 'commitStagedVotes',
      call: () => service.commitStagedVotes('event-123', 'user-123'),
    },
  ])('$method event checks', ({ call }) => {
    beforeEach(() => {
      mockTimeSlotRepository.findIdsByEventId.mockResolvedValue(['slot-1']);
      mockVoteRepository.findUserStagedVote.mockResolvedValue({
        slotIds: ['slot-1'],
        baselineSlotIds: [],
        updatedAt: new Date(),
      });
      mockVoteRepository.commitStagedVotes.mockResolvedValue({
        availableSlotIds: ['slot-1'],
      });
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    const expectNothingWritten = () => {
      expect(voteRepository.runInStagedVoteLock).not.toHaveBeenCalled();
    };

    it('rejects an event that does not exist', async () => {
      mockVoteRepository.findEventVotingInfo.mockResolvedValue(null);

      await expect(call()).rejects.toThrow(
        new BadRequestException('活動不存在'),
      );
      expectNothingWritten();
    });

    it('rejects a deleted event', async () => {
      mockVoteRepository.findEventVotingInfo.mockResolvedValue({
        votingDeadline: null,
        isDeleted: true,
      });

      await expect(call()).rejects.toThrow(
        new BadRequestException('活動不存在'),
      );
      expectNothingWritten();
    });

    // The deadline is stored as naive wall-clock digits: 08:00 in Taipei is
    // really 00:00Z, so each case sits on one side of that instant.
    const taipeiDeadline = {
      votingDeadline: new Date('2024-12-24T08:00:00Z'),
      isDeleted: false,
      timeZone: 'Asia/Taipei',
    };

    it("rejects once the deadline has passed in the event's time zone", async () => {
      jest.useFakeTimers().setSystemTime(new Date('2024-12-24T04:00:00Z'));
      mockVoteRepository.findEventVotingInfo.mockResolvedValue(taipeiDeadline);

      await expect(call()).rejects.toThrow(
        new BadRequestException('投票已截止'),
      );
      expectNothingWritten();
    });

    it("accepts until the deadline in the event's time zone", async () => {
      jest.useFakeTimers().setSystemTime(new Date('2024-12-23T23:59:00Z'));
      mockVoteRepository.findEventVotingInfo.mockResolvedValue(taipeiDeadline);

      await expect(call()).resolves.toMatchObject({ success: true });
    });

    it('rejects slots that belong to another event', async () => {
      mockVoteRepository.findEventVotingInfo.mockResolvedValue({
        votingDeadline: null,
        isDeleted: false,
      });
      mockTimeSlotRepository.findIdsByEventId.mockResolvedValue(['slot-2']);

      await expect(call()).rejects.toThrow(
        new BadRequestException('部分時段不屬於此活動'),
      );
      expect(voteRepository.upsertStagedVote).not.toHaveBeenCalled();
      expect(voteRepository.commitStagedVotes).not.toHaveBeenCalled();
    });
  });

  describe('updateStagedVotes', () => {
    const eventId = 'event-123';
    const userId = 'user-123';

    it('should initialize base from unavailable mode defaults for first-time voter', async () => {
      mockVoteRepository.findEventVotingInfo.mockResolvedValue({
        votingDeadline: null,
        isDeleted: false,
      });
      mockTimeSlotRepository.findIdsByEventId.mockResolvedValue([
        'slot-1',
        'slot-2',
        'slot-3',
      ]);
      mockVoteRepository.findUserStagedVote.mockResolvedValue(null);
      mockVoteRepository.findParticipantVoteStatus.mockResolvedValue({
        hasVoted: false,
      });
      mockVoteRepository.upsertStagedVote.mockResolvedValue({});

      const result = await service.updateStagedVotes(eventId, userId, {
        addSlotIds: [],
        removeSlotIds: ['slot-1'],
        voteMode: VoteMode.UNAVAILABLE,
      });

      expect(voteRepository.upsertStagedVote).toHaveBeenCalledWith(
        eventId,
        userId,
        ['slot-2', 'slot-3'],
        ['slot-1', 'slot-2', 'slot-3'],
        mockTransactionClient,
      );
      expect(result).toEqual({ success: true, stagedSlotCount: 2 });
    });

    it('should use existing staged vote as base when staged exists', async () => {
      mockVoteRepository.findEventVotingInfo.mockResolvedValue({
        votingDeadline: null,
        isDeleted: false,
      });
      mockTimeSlotRepository.findIdsByEventId.mockResolvedValue([
        'slot-1',
        'slot-2',
        'slot-3',
      ]);
      mockVoteRepository.findParticipantVoteStatus.mockResolvedValue({
        hasVoted: true,
      });
      mockVoteRepository.findUserStagedVote.mockResolvedValue({
        slotIds: ['slot-1'],
        baselineSlotIds: ['slot-1'],
        updatedAt: new Date(),
      });
      mockVoteRepository.upsertStagedVote.mockResolvedValue({});

      const result = await service.updateStagedVotes(eventId, userId, {
        addSlotIds: ['slot-2'],
        removeSlotIds: [],
        voteMode: VoteMode.AVAILABLE,
      });

      expect(voteRepository.findParticipantVoteStatus).toHaveBeenCalledWith(
        eventId,
        userId,
      );
      expect(voteRepository.findUserCommittedSlotIds).not.toHaveBeenCalled();
      expect(voteRepository.upsertStagedVote).toHaveBeenCalledWith(
        eventId,
        userId,
        ['slot-1', 'slot-2'],
        ['slot-1'],
        mockTransactionClient,
      );
      expect(result).toEqual({ success: true, stagedSlotCount: 2 });
    });

    it('should initialize base from committed votes when hasVoted is true', async () => {
      mockVoteRepository.findEventVotingInfo.mockResolvedValue({
        votingDeadline: null,
        isDeleted: false,
      });
      mockTimeSlotRepository.findIdsByEventId.mockResolvedValue([
        'slot-1',
        'slot-2',
        'slot-3',
      ]);
      mockVoteRepository.findUserStagedVote.mockResolvedValue(null);
      mockVoteRepository.findParticipantVoteStatus.mockResolvedValue({
        hasVoted: true,
      });
      mockVoteRepository.findUserCommittedSlotIds.mockResolvedValue(['slot-1']);
      mockVoteRepository.upsertStagedVote.mockResolvedValue({});

      const result = await service.updateStagedVotes(eventId, userId, {
        addSlotIds: ['slot-3'],
        removeSlotIds: [],
      });

      expect(voteRepository.findUserCommittedSlotIds).toHaveBeenCalledWith(
        eventId,
        userId,
        mockTransactionClient,
      );
      expect(voteRepository.upsertStagedVote).toHaveBeenCalledWith(
        eventId,
        userId,
        ['slot-1', 'slot-3'],
        ['slot-1'],
        mockTransactionClient,
      );
      expect(result).toEqual({ success: true, stagedSlotCount: 2 });
    });

    it('should delete staged vote when update returns to baseline', async () => {
      mockVoteRepository.findEventVotingInfo.mockResolvedValue({
        votingDeadline: null,
        isDeleted: false,
      });
      mockTimeSlotRepository.findIdsByEventId.mockResolvedValue([
        'slot-1',
        'slot-2',
        'slot-3',
      ]);
      mockVoteRepository.findParticipantVoteStatus.mockResolvedValue({
        hasVoted: true,
      });
      mockVoteRepository.findUserStagedVote.mockResolvedValue({
        slotIds: ['slot-1', 'slot-2'],
        baselineSlotIds: ['slot-1'],
        updatedAt: new Date(),
      });
      mockVoteRepository.deleteStagedVote.mockResolvedValue({ count: 1 });

      const result = await service.updateStagedVotes(eventId, userId, {
        addSlotIds: [],
        removeSlotIds: ['slot-2'],
      });

      expect(voteRepository.deleteStagedVote).toHaveBeenCalledWith(
        eventId,
        userId,
        mockTransactionClient,
      );
      expect(voteRepository.upsertStagedVote).not.toHaveBeenCalled();
      expect(result).toEqual({ success: true, stagedSlotCount: 0 });
    });

    describe('when a first-time voter switches modes', () => {
      const allSlotIds = ['slot-1', 'slot-2'];
      const update = (
        draft: { slotIds: string[]; baselineSlotIds: string[] },
        dto: Parameters<VoteService['updateStagedVotes']>[2],
      ) => {
        mockVoteRepository.findEventVotingInfo.mockResolvedValue({
          votingDeadline: null,
          isDeleted: false,
        });
        mockTimeSlotRepository.findIdsByEventId.mockResolvedValue(allSlotIds);
        mockVoteRepository.findUserStagedVote.mockResolvedValue({
          ...draft,
          updatedAt: new Date(),
        });
        return service.updateStagedVotes('event-123', 'user-123', dto);
      };
      const expectDraft = (slotIds: string[], baselineSlotIds: string[]) => {
        expect(voteRepository.deleteStagedVote).not.toHaveBeenCalled();
        expect(voteRepository.upsertStagedVote).toHaveBeenCalledWith(
          'event-123',
          'user-123',
          slotIds,
          baselineSlotIds,
          mockTransactionClient,
        );
      };

      it('keeps a draft that marks every slot unavailable', async () => {
        await update(
          { slotIds: ['slot-1'], baselineSlotIds: [] },
          { removeSlotIds: ['slot-1'], voteMode: VoteMode.UNAVAILABLE },
        );
        expectDraft([], allSlotIds);
      });

      it('keeps a draft that marks every slot available', async () => {
        await update(
          { slotIds: ['slot-2'], baselineSlotIds: allSlotIds },
          { addSlotIds: ['slot-1'], voteMode: VoteMode.AVAILABLE },
        );
        expectDraft(allSlotIds, []);
      });

      it('drops the draft once nothing is marked in the new mode', async () => {
        await update(
          { slotIds: ['slot-1'], baselineSlotIds: [] },
          { addSlotIds: ['slot-2'], voteMode: VoteMode.UNAVAILABLE },
        );
        expect(voteRepository.deleteStagedVote).toHaveBeenCalled();
        expect(voteRepository.upsertStagedVote).not.toHaveBeenCalled();
      });

      it('keeps comparing with the saved vote after voting once', async () => {
        mockVoteRepository.findParticipantVoteStatus.mockResolvedValue({
          hasVoted: true,
        });
        await update(
          { slotIds: allSlotIds, baselineSlotIds: ['slot-1'] },
          { removeSlotIds: ['slot-2'], voteMode: VoteMode.UNAVAILABLE },
        );
        expect(voteRepository.deleteStagedVote).toHaveBeenCalled();
      });
    });

    it('should throw ForbiddenException when user is not expected participant', async () => {
      mockVoteRepository.findEventVotingInfo.mockResolvedValue({
        votingDeadline: null,
        isDeleted: false,
      });
      mockTimeSlotRepository.findIdsByEventId.mockResolvedValue(['slot-1']);
      mockVoteRepository.findParticipantVoteStatus.mockResolvedValue(null);

      await expect(
        service.updateStagedVotes(eventId, userId, { addSlotIds: ['slot-1'] }),
      ).rejects.toThrow(new ForbiddenException('非活動參與者不可投票'));
    });
  });

  describe('updateStagedVotes under concurrent requests', () => {
    const eventId = 'event-123';
    const userId = 'user-123';
    const allSlotIds = ['slot-1', 'slot-2', 'slot-3', 'slot-4'];

    let store: { slotIds: string[]; baselineSlotIds: string[] } | null;

    const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

    beforeEach(() => {
      store = null;
      let lockChain: Promise<unknown> = Promise.resolve();

      mockVoteRepository.findEventVotingInfo.mockImplementation(async () => {
        await tick();
        return { votingDeadline: null, isDeleted: false };
      });
      mockTimeSlotRepository.findIdsByEventId.mockImplementation(async () => {
        await tick();
        return allSlotIds;
      });
      mockVoteRepository.findParticipantVoteStatus.mockImplementation(
        async () => {
          await tick();
          return { hasVoted: false };
        },
      );
      mockVoteRepository.findUserStagedVote.mockImplementation(async () => {
        await tick();
        return store ? { ...store, updatedAt: new Date() } : null;
      });
      mockVoteRepository.upsertStagedVote.mockImplementation(
        async (
          _eventId: string,
          _userId: string,
          slotIds: string[],
          baselineSlotIds: string[],
        ) => {
          await tick();
          store = { slotIds, baselineSlotIds };
          return {};
        },
      );
      mockVoteRepository.deleteStagedVote.mockImplementation(async () => {
        await tick();
        store = null;
        return { count: 1 };
      });

      // A real critical section: a second caller's callback does not start
      // until the first one has finished, which is what the advisory lock
      // buys us in Postgres.
      mockVoteRepository.runInStagedVoteLock.mockImplementation(
        async (
          _eventId: string,
          _userId: string,
          fn: (tx: Prisma.TransactionClient) => Promise<unknown>,
        ) => {
          const run = lockChain.then(() => fn(mockTransactionClient));
          lockChain = run.catch(() => undefined);
          return run;
        },
      );
    });

    it('keeps both slots when two clicks overlap', async () => {
      await Promise.all([
        service.updateStagedVotes(eventId, userId, {
          addSlotIds: ['slot-1'],
          removeSlotIds: [],
          voteMode: VoteMode.AVAILABLE,
        }),
        service.updateStagedVotes(eventId, userId, {
          addSlotIds: ['slot-2'],
          removeSlotIds: [],
          voteMode: VoteMode.AVAILABLE,
        }),
      ]);

      expect(store?.slotIds).toEqual(['slot-1', 'slot-2']);
    });

    it('keeps the draft alive when a removal overlaps an addition', async () => {
      await service.updateStagedVotes(eventId, userId, {
        addSlotIds: ['slot-1', 'slot-2', 'slot-3'],
        removeSlotIds: [],
        voteMode: VoteMode.AVAILABLE,
      });

      await Promise.all([
        service.updateStagedVotes(eventId, userId, {
          addSlotIds: ['slot-4'],
          removeSlotIds: [],
          voteMode: VoteMode.AVAILABLE,
        }),
        service.updateStagedVotes(eventId, userId, {
          addSlotIds: [],
          removeSlotIds: ['slot-3'],
          voteMode: VoteMode.AVAILABLE,
        }),
      ]);

      expect(store?.slotIds).toEqual(['slot-1', 'slot-2', 'slot-4']);
    });
  });

  describe('commitStagedVotes racing updateStagedVotes', () => {
    const eventId = 'event-123';
    const userId = 'user-123';
    const allSlotIds = ['slot-1', 'slot-2', 'slot-3', 'slot-4'];

    let db: {
      draft: { slotIds: string[]; baselineSlotIds: string[] } | null;
      committed: string[];
      hasVoted: boolean;
    };
    let lockHeld: boolean;
    let onBlockedOnLock: () => void;
    let gateCommitRead: Promise<void>;
    let releaseCommitRead: () => void;
    let onCommitReadReached: () => void;

    const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

    beforeEach(() => {
      lockHeld = false;
      onBlockedOnLock = () => undefined;
      gateCommitRead = new Promise((resolve) => (releaseCommitRead = resolve));
      let lockChain: Promise<unknown> = Promise.resolve();
      let stagedReads = 0;

      mockVoteRepository.findEventVotingInfo.mockImplementation(async () => {
        await tick();
        return { votingDeadline: null, isDeleted: false };
      });
      mockTimeSlotRepository.findIdsByEventId.mockImplementation(async () => {
        await tick();
        return allSlotIds;
      });
      mockVoteRepository.findParticipantVoteStatus.mockImplementation(
        async () => {
          await tick();
          return { hasVoted: db.hasVoted };
        },
      );
      mockVoteRepository.findUserCommittedSlotIds.mockImplementation(
        async () => {
          await tick();
          return [...db.committed];
        },
      );
      // The first draft read is the commit's: hold it there so the PATCH
      // lands inside the window the race needs.
      mockVoteRepository.findUserStagedVote.mockImplementation(async () => {
        await tick();
        const snapshot = db.draft
          ? { ...db.draft, updatedAt: new Date() }
          : null;
        if (stagedReads++ === 0) {
          onCommitReadReached();
          await gateCommitRead;
        }
        return snapshot;
      });
      mockVoteRepository.upsertStagedVote.mockImplementation(
        async (
          _eventId: string,
          _userId: string,
          slotIds: string[],
          baselineSlotIds: string[],
        ) => {
          await tick();
          db.draft = { slotIds, baselineSlotIds };
          return {};
        },
      );
      mockVoteRepository.deleteStagedVote.mockImplementation(async () => {
        await tick();
        db.draft = null;
        return { count: 1 };
      });
      mockVoteRepository.commitStagedVotes.mockImplementation(
        async (_eventId: string, _userId: string, slotIds: string[]) => {
          await tick();
          db.committed = slotIds;
          db.hasVoted = true;
          db.draft = null;
          return { availableSlotIds: slotIds };
        },
      );
      mockVoteRepository.runInStagedVoteLock.mockImplementation(
        async (
          _eventId: string,
          _userId: string,
          fn: (tx: Prisma.TransactionClient) => Promise<unknown>,
        ) => {
          if (lockHeld) onBlockedOnLock();
          const run = lockChain.then(async () => {
            lockHeld = true;
            try {
              return await fn(mockTransactionClient);
            } finally {
              lockHeld = false;
            }
          });
          lockChain = run.catch(() => undefined);
          return run;
        },
      );
    });

    /**
     * Start the commit, hold it right after it reads the draft, fire a PATCH,
     * and let the commit go only once the PATCH has either finished or is
     * waiting on the lock. Both outcomes are reached without timing guesses.
     */
    const raceCommitAgainstPatch = async (patch: {
      addSlotIds: string[];
      removeSlotIds: string[];
    }) => {
      const commitReadReached = new Promise<void>(
        (resolve) => (onCommitReadReached = resolve),
      );
      const commit = service.commitStagedVotes(eventId, userId);
      await commitReadReached;

      const patchBlocked = new Promise<void>(
        (resolve) => (onBlockedOnLock = resolve),
      );
      const update = service.updateStagedVotes(eventId, userId, {
        ...patch,
        voteMode: VoteMode.AVAILABLE,
      });
      await Promise.race([update, patchBlocked]);

      releaseCommitRead();
      await Promise.all([commit, update]);
    };

    it('keeps a PATCH that lands while the commit is in flight', async () => {
      db = {
        draft: { slotIds: ['slot-1', 'slot-2'], baselineSlotIds: ['slot-1'] },
        committed: ['slot-1'],
        hasVoted: true,
      };

      await raceCommitAgainstPatch({
        addSlotIds: ['slot-3'],
        removeSlotIds: [],
      });

      expect(db.committed).toEqual(['slot-1', 'slot-2']);
      expect(db.draft).toEqual({
        slotIds: ['slot-1', 'slot-2', 'slot-3'],
        baselineSlotIds: ['slot-1', 'slot-2'],
      });
    });

    it('bases a first-time voter PATCH on the votes the racing commit wrote', async () => {
      db = {
        draft: { slotIds: ['slot-1', 'slot-2'], baselineSlotIds: [] },
        committed: [],
        hasVoted: false,
      };

      await raceCommitAgainstPatch({
        addSlotIds: ['slot-3'],
        removeSlotIds: [],
      });

      expect(db.committed).toEqual(['slot-1', 'slot-2']);
      expect(db.draft).toEqual({
        slotIds: ['slot-1', 'slot-2', 'slot-3'],
        baselineSlotIds: ['slot-1', 'slot-2'],
      });
    });
  });

  describe('commitStagedVotes', () => {
    const eventId = 'event-123';
    const userId = 'user-123';

    it('should commit staged votes and clear draft', async () => {
      mockVoteRepository.findEventVotingInfo.mockResolvedValue({
        votingDeadline: null,
        isDeleted: false,
      });
      mockTimeSlotRepository.findIdsByEventId.mockResolvedValue([
        'slot-1',
        'slot-2',
      ]);
      mockVoteRepository.findUserStagedVote.mockResolvedValue({
        slotIds: ['slot-1'],
        baselineSlotIds: ['slot-1'],
        updatedAt: new Date(),
      });
      mockVoteRepository.commitStagedVotes.mockResolvedValue({
        availableSlotIds: ['slot-1'],
      });

      const result = await service.commitStagedVotes(eventId, userId);

      expect(voteRepository.findUserStagedVote).toHaveBeenCalledWith(
        eventId,
        userId,
        mockTransactionClient,
      );
      expect(voteRepository.commitStagedVotes).toHaveBeenCalledWith(
        eventId,
        userId,
        ['slot-1'],
        mockTransactionClient,
      );
      expect(result).toEqual({ success: true, committedSlots: 1 });
    });

    it('should throw ForbiddenException when user is not expected participant', async () => {
      mockVoteRepository.findEventVotingInfo.mockResolvedValue({
        votingDeadline: null,
        isDeleted: false,
      });
      mockTimeSlotRepository.findIdsByEventId.mockResolvedValue(['slot-1']);
      mockVoteRepository.findParticipantVoteStatus.mockResolvedValue(null);

      await expect(service.commitStagedVotes(eventId, userId)).rejects.toThrow(
        new ForbiddenException('非活動參與者不可投票'),
      );
    });

    it('should throw when there is no staged vote to commit', async () => {
      mockVoteRepository.findEventVotingInfo.mockResolvedValue({
        votingDeadline: null,
        isDeleted: false,
      });
      mockTimeSlotRepository.findIdsByEventId.mockResolvedValue(['slot-1']);
      mockVoteRepository.findUserStagedVote.mockResolvedValue(null);

      await expect(service.commitStagedVotes(eventId, userId)).rejects.toThrow(
        new BadRequestException('尚無暫存投票可提交'),
      );
    });
  });
});
