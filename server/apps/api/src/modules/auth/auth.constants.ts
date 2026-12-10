/** Access token (JWT) lifetime, in seconds. */
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

/** The web client's refresh token cookie (docs/api.md, "Authentication"). */
export const REFRESH_COOKIE = 'area_refresh';
export const REFRESH_COOKIE_PATH = '/api/v1/auth';
