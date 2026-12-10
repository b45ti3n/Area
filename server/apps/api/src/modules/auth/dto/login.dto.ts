import { z } from 'zod';
import { emailSchema } from './email.schema.js';

export const loginSchema = z.strictObject({
  email: emailSchema,
  // Any length: a password that could not be registered simply doesn't match.
  password: z.string().min(1).max(1024),
  client: z.enum(['web', 'mobile']),
});
export type LoginInput = z.infer<typeof loginSchema>;
