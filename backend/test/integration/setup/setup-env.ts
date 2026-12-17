import { resolveTestDatabaseUrl } from './test-database';

// Prisma falls back to DATABASE_URL from backend/.env, which is the dev
// database; point it at the test database before any client is created.
process.env.DATABASE_URL = resolveTestDatabaseUrl();
