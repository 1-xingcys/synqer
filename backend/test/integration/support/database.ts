import { Provider } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import { PrismaService } from '../../../src/prisma/prisma.service';

/**
 * A Nest testing module wired to the real test database. PrismaService is
 * always included; pass the providers under test. Close it in afterAll.
 */
export async function createIntegrationModule(
  providers: Provider[],
): Promise<TestingModule> {
  const moduleRef = await Test.createTestingModule({
    providers: [PrismaService, ...providers],
  }).compile();
  await moduleRef.init();
  return moduleRef;
}

/** Empty every application table, keeping the migration history. */
export async function resetDatabase(prisma: PrismaClient) {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;

  const list = tables.map((t) => `"public"."${t.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} CASCADE`);
}
