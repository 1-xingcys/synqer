import type { CookieOptions } from 'express';

export const SESSION_COOKIE_NAME = 'synqer.sid';

/**
 * Shared by the session middleware and logout, since clearCookie only works
 * when the attributes match. Only production needs the parent domain: the
 * Next middleware on synqer.club reads the cookie api.synqer.club sets.
 */
export function sessionCookieOptions(isProduction: boolean): CookieOptions {
  return {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    domain: isProduction ? '.synqer.club' : undefined,
  };
}
