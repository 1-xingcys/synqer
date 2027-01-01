import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { seedVotingEvent } from '../../test/integration/factories/voting.factory';
import {
  createIntegrationModule,
  resetDatabase,
} from '../../test/integration/support/database';
import { UsersService } from './users.service';

describe('UsersService voting guide (integration)', () => {
  let moduleRef: TestingModule;
  let service: UsersService;
  let prisma: PrismaService;

  beforeAll(async () => {
    moduleRef = await createIntegrationModule([UsersService]);
    service = moduleRef.get(UsersService);
    prisma = moduleRef.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  const seenAt = async (userId: string) =>
    (await service.findUserById(userId))?.voteGuideSeenAt;

  it('marks only the given user and keeps the first time', async () => {
    const first = await prisma.user.create({ data: {} });
    const other = await prisma.user.create({ data: {} });
    expect(await seenAt(first.id)).toBeNull();

    await service.markVoteGuideSeen(first.id);
    const firstTime = await seenAt(first.id);
    await service.markVoteGuideSeen(first.id);

    expect(firstTime).toBeInstanceOf(Date);
    expect(await seenAt(first.id)).toEqual(firstTime);
    expect(await seenAt(other.id)).toBeNull();
  });

  it('backfills people who have voted, even with no slot selected', async () => {
    const voter = await seedVotingEvent(prisma, {
      slotCount: 2,
      hasVoted: true,
    });
    const nonVoter = await seedVotingEvent(prisma, { slotCount: 2 });

    const migration = readFileSync(
      path.resolve(
        __dirname,
        '../../prisma/migrations/20270101120000_add_vote_guide_seen_at/migration.sql',
      ),
      'utf8',
    );
    await prisma.$executeRawUnsafe(
      migration.slice(migration.indexOf('UPDATE')),
    );

    expect(await seenAt(voter.userId)).toBeInstanceOf(Date);
    expect(await seenAt(nonVoter.userId)).toBeNull();
  });
});
