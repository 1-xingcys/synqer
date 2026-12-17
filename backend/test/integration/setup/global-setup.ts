import { execSync } from 'node:child_process';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { resolveTestDatabaseUrl, testDatabaseName } from './test-database';

/**
 * Create the test database if it is missing and bring it up to the latest
 * migration, so `db:up` is the only step a developer needs beforehand.
 */
export default async function globalSetup() {
  const url = resolveTestDatabaseUrl();
  const databaseName = testDatabaseName(url);

  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const admin = new PrismaClient({ datasourceUrl: adminUrl.toString() });

  try {
    const existing = await admin.$queryRaw<unknown[]>`
      SELECT 1 FROM pg_database WHERE datname = ${databaseName}`;
    if (existing.length === 0) {
      await admin.$executeRawUnsafe(`CREATE DATABASE "${databaseName}"`);
    }
  } catch (error) {
    const host = `${adminUrl.hostname}:${adminUrl.port}`;
    throw new Error(
      `Cannot reach the integration test Postgres at ${host}. ` +
        'Start it with `npm run db:up`, or set TEST_DATABASE_URL.\n' +
        String(error),
    );
  } finally {
    await admin.$disconnect();
  }

  execSync('npx prisma migrate deploy', {
    cwd: path.resolve(__dirname, '../../..'),
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  });
}
