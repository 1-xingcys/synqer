import { sessionCookieOptions } from './session-cookie';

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
