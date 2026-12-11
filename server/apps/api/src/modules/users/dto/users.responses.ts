import { z } from 'zod';
import { dateTimeSchema } from '../../../common/schemas/date-time.js';

/** Answer of `GET /users/me`. */
export const userProfileSchema = z
  .object({
    id: z.uuid(),
    email: z.string(),
    emailVerified: z.boolean(),
    locale: z.enum(['en', 'fr']),
    hasPassword: z.boolean(),
    identities: z.array(
      z.object({
        id: z.uuid(),
        provider: z.string(),
        createdAt: dateTimeSchema,
      }),
    ),
    createdAt: dateTimeSchema,
  })
  .meta({ id: 'UserProfile' });
