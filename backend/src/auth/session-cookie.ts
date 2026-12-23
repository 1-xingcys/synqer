import type { CookieOptions, Request } from 'express';

export const SESSION_COOKIE_NAME = 'synqer.sid';

/**
 * Shared by the session middleware and logout, since clearCookie only works
 * when the attributes match. Only production needs the parent domain: the
 * Next middleware on synqer.club reads the cookie api-sg.synqer.club sets.
 */
export function sessionCookieOptions(isProduction: boolean): CookieOptions {
  return {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    domain: isProduction ? '.synqer.club' : undefined,
  };
}

/**
 * Logs the user in on a fresh session id, so an id planted before login
 * (session fixation) never becomes authenticated.
 */
export async function establishSession(
  req: Request,
  userId: string,
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    req.session.regenerate((err?: Error) => (err ? reject(err) : resolve()));
  });

  req.session.userId = userId;

  // Persist before the response goes out, so the redirect or JSON reply
  // never races ahead of the store write.
  await new Promise<void>((resolve, reject) => {
    req.session.save((err?: Error) => (err ? reject(err) : resolve()));
  });
}
