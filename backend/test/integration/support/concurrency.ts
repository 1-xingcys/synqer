import { PrismaClient } from '@prisma/client';

type AsyncMethod = (...args: unknown[]) => Promise<unknown>;

/**
 * Hold the next call to an async method once it has returned, before its
 * result reaches the caller, so a second request can be sent into the window
 * between that step and the one after it. Undone by jest.restoreAllMocks.
 */
export function holdNextCall<T extends object>(
  target: T,
  method: keyof T & string,
) {
  const methods = target as unknown as Record<string, AsyncMethod>;
  const original = methods[method];
  let markReached!: () => void;
  let release!: () => void;
  const reached = new Promise<void>((resolve) => (markReached = resolve));
  const gate = new Promise<void>((resolve) => (release = resolve));
  let held = false;

  jest.spyOn(methods, method).mockImplementation(async (...args: unknown[]) => {
    const result = await Reflect.apply(original, target, args);
    if (!held) {
      held = true;
      markReached();
      await gate;
    }
    return result;
  });

  return { reached, release };
}

/**
 * Wait until `pending` either settles or is waiting on an advisory lock in
 * Postgres. Which one happens first is what lock tests assert.
 */
export async function settledOrBlockedOnLock(
  prisma: PrismaClient,
  pending: Promise<unknown>,
): Promise<'settled' | 'blocked'> {
  let settled = false;
  pending.then(
    () => (settled = true),
    () => (settled = true),
  );

  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    if (settled) return 'settled';
    const [{ waiting }] = await prisma.$queryRaw<{ waiting: number }[]>`
      SELECT count(*)::int AS waiting FROM pg_locks
      WHERE locktype = 'advisory' AND NOT granted`;
    if (waiting > 0) return 'blocked';
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('Request neither finished nor waited on the lock within 5s');
}
