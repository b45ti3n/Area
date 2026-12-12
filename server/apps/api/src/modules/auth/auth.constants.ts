/** Access token (JWT) lifetime, in seconds. */
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

/** The web client's refresh token cookie (docs/api.md, "Authentication"). */
export const REFRESH_COOKIE = 'area_refresh';
/**
 * Sent only to `/api/v1/auth`, never readable by scripts, only over HTTPS (browsers make an
 * exception for localhost), and never on a request started by another site.
 */
export const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  path: '/api/v1/auth',
} as const;
