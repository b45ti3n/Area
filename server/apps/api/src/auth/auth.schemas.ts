import { z } from 'zod';
import { lengthBetween } from '../common/string-length.js';

/** Trimmed and stored in lower case. */
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
/** Never trimmed: spaces are part of the password. */
const password = lengthBetween(10, 128);

export const registerSchema = z.strictObject({
  email,
  password,
  locale: z.enum(['en', 'fr']).default('en'),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const verifyEmailSchema = z.strictObject({
  token: z.string().min(1).max(256),
});
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

export const loginSchema = z.strictObject({
  email,
  // Any length: a password that could not be registered simply doesn't match.
  password: z.string().min(1).max(1024),
  client: z.enum(['web', 'mobile']),
});
export type LoginInput = z.infer<typeof loginSchema>;
