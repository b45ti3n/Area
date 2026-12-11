import { z } from 'zod';

/** Answer of `/auth/login` and `/auth/refresh`. */
export const signedInSchema = z
  .object({
    accessToken: z.string().describe('JWT, sent as `Authorization: Bearer`'),
    expiresIn: z.int().describe('Lifetime of the access token, in seconds'),
    refreshToken: z
      .string()
      .optional()
      .describe(
        'Only for `client: "mobile"`. The web client gets it in the `area_refresh` cookie.',
      ),
  })
  .meta({ id: 'SignedIn' });

/** Answer of `/auth/register`: always `{}`. */
export const registeredSchema = z.object({});
