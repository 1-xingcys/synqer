import { TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../../prisma/prisma.service';
import { VoteRepository } from './vote.repository';
import { createIntegrationModule } from '../../../../test/integration/support/database';
import { settledOrBlockedOnLock } from '../../../../test/integration/support/concurrency';

describe('VoteRepository (integration)', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let repository: VoteRepository;

  beforeAll(async () => {
    moduleRef = await createIntegrationModule([VoteRepository]);
    prisma = moduleRef.get(PrismaService);
    repository = moduleRef.get(VoteRepository);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  describe('runInStagedVoteLock', () => {
    const holdLock = (userId: string) => {
      let entered!: () => void;
      let release!: () => void;
      const inside = new Promise<void>((resolve) => (entered = resolve));
      const gate = new Promise<void>((resolve) => (release = resolve));
      const done = repository.runInStagedVoteLock(
        'event-1',
        userId,
        async () => {
          entered();
          await gate;
        },
      );
      return { inside, release, done };
    };

    it('makes a second caller for the same voter wait for the first', async () => {
      const first = holdLock('user-1');
      await first.inside;

      let secondRan = false;
      const second = repository.runInStagedVoteLock('event-1', 'user-1', () => {
        secondRan = true;
        return Promise.resolve();
      });
      const outcome = await settledOrBlockedOnLock(prisma, second);
      const ranWhileHeld = secondRan;

      first.release();
      await Promise.all([first.done, second]);

      expect(outcome).toBe('blocked');
      expect(ranWhileHeld).toBe(false);
      expect(secondRan).toBe(true);
    });

    it('lets callers for different voters run at the same time', async () => {
      const first = holdLock('user-1');
      await first.inside;

      const second = repository.runInStagedVoteLock('event-1', 'user-2', () =>
        Promise.resolve(),
      );
      const outcome = await settledOrBlockedOnLock(prisma, second);

      first.release();
      await Promise.all([first.done, second]);

      expect(outcome).toBe('settled');
    });
  });
});
