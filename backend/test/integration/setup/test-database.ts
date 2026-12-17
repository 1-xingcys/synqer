/**
 * Where the integration tests run. Defaults to a synqer_test database in the
 * docker-compose Postgres; CI points TEST_DATABASE_URL at its own service.
 */
const DEFAULT_TEST_DATABASE_URL =
  'postgresql://synqer:synqer@localhost:5435/synqer_test?schema=public';

export function resolveTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL || DEFAULT_TEST_DATABASE_URL;
  const databaseName = testDatabaseName(url);

  // Every test truncates the whole schema, so refuse anything that could be
  // the dev database, a production dump, or Neon.
  if (!databaseName.endsWith('_test')) {
    throw new Error(
      `Refusing to run integration tests against "${databaseName}": the database name must end in _test.`,
    );
  }

  return url;
}

export function testDatabaseName(url: string): string {
  return new URL(url).pathname.replace(/^\//, '');
}
