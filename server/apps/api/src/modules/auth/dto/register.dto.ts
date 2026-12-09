import { z } from 'zod';
import { lengthBetween } from '../../../common/schemas/string-length.js';
import { emailSchema } from './email.schema.js';

export const registerSchema = z.strictObject({
  email: emailSchema,
  /** Never trimmed: spaces are part of the password. */
  password: lengthBetween(10, 128),
  locale: z.enum(['en', 'fr']).default('en'),
});
export type RegisterInput = z.infer<typeof registerSchema>;
