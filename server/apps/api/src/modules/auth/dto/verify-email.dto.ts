import { z } from 'zod';

export const verifyEmailSchema = z.strictObject({
  token: z.string().min(1).max(256),
});
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
