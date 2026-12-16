import type { Request } from 'express';
import { establishSession, sessionCookieOptions } from './session-cookie';

type FakeSession = {
  id: string;
  userId?: string;
  regenerate: jest.Mock;
  save: jest.Mock;
};

function makeReq(options: { regenerateError?: Error; saveError?: Error } = {}) {
  const req = {} as { session: FakeSession };
  const saved: Array<{ id: string; userId?: string }> = [];

  const makeSession = (id: string): FakeSession => ({
    id,
    regenerate: jest.fn((cb: (err?: Error) => void) => {
      if (options.regenerateError) return cb(options.regenerateError);
      // express-session replaces req.session with a brand new object.
      req.session = makeSession(`${id}-regenerated`);
      cb();
    }),
    save: jest.fn((cb: (err?: Error) => void) => {
      if (options.saveError) return cb(options.saveError);
      saved.push({ id: req.session.id, userId: req.session.userId });
      cb();
    }),
  });

  req.session = makeSession('planted');
  return { req, saved };
}

describe('establishSession', () => {
  it('stores the user on a new session id, never the incoming one', async () => {
    const { req, saved } = makeReq();

    await establishSession(req as unknown as Request, '42');

    expect(req.session.id).toBe('planted-regenerated');
    expect(saved).toEqual([{ id: 'planted-regenerated', userId: '42' }]);
  });

  it('rejects and stores nothing when regenerate fails', async () => {
    const { req, saved } = makeReq({
      regenerateError: new Error('store down'),
    });

    await expect(
      establishSession(req as unknown as Request, '42'),
    ).rejects.toThrow('store down');
    expect(req.session.userId).toBeUndefined();
    expect(saved).toEqual([]);
  });

  it('rejects when save fails', async () => {
    const { req } = makeReq({ saveError: new Error('write failed') });

    await expect(
      establishSession(req as unknown as Request, '42'),
    ).rejects.toThrow('write failed');
  });
});

describe('sessionCookieOptions', () => {
  it('is secure and lax in every environment', () => {
    for (const isProduction of [true, false]) {
      expect(sessionCookieOptions(isProduction)).toMatchObject({
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      });
    }
  });

  it('shares the cookie across synqer.club subdomains only in production', () => {
    expect(sessionCookieOptions(true).domain).toBe('.synqer.club');
    expect(sessionCookieOptions(false).domain).toBeUndefined();
  });
});
