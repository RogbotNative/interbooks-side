import { parseCookie } from 'cookie';
import type { CookieOptions, Request, Response } from 'express';
import { API_PREFIX } from '../../app.setup';

/**
 * The admin web's refresh token (ARCHITECTURE.md §3): httpOnly so page scripts can never read it,
 * SameSite=Strict so other sites can't make the browser send it, and only sent to /v1/auth.
 * Secure everywhere but local dev, which runs on plain http://localhost.
 */
export const REFRESH_COOKIE_NAME = 'bookz_refresh';
export const REFRESH_COOKIE_PATH = `/${API_PREFIX}/auth`;

export function refreshCookieOptions(secure: boolean): CookieOptions {
  return { httpOnly: true, secure, sameSite: 'strict', path: REFRESH_COOKIE_PATH };
}

export function setRefreshCookie(
  res: Response,
  token: string,
  expiresAt: Date,
  secure: boolean,
): void {
  res.cookie(REFRESH_COOKIE_NAME, token, { ...refreshCookieOptions(secure), expires: expiresAt });
}

export function clearRefreshCookie(res: Response, secure: boolean): void {
  res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions(secure));
}

export function readRefreshCookie(req: Request): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  return parseCookie(header)[REFRESH_COOKIE_NAME] || undefined;
}
