import { z } from 'zod';

/**
 * Body of `/auth/refresh` and `/auth/logout`. The mobile client sends the token here; the
 * web client sends no body, its token is in the `area_refresh` cookie.
 */
export const refreshTokenSchema = z
  .strictObject({ refreshToken: z.string().min(1).max(256).optional() })
  .optional();
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
