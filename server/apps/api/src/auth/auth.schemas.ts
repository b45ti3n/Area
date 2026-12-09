import { z } from 'zod';

/** Counts code points, not UTF-16 units: an emoji counts as one character. */
function codePointLength(value: string): number {
  let length = 0;
  for (let i = 0; i < value.length; i++) {
    const unit = value.charCodeAt(i);
    // The high half of a surrogate pair: the low half belongs to the same code point.
    if (unit >= 0xd800 && unit <= 0xdbff && i + 1 < value.length) i++;
    length++;
  }
  return length;
}

function lengthBetween(min: number, max: number) {
  return z.string().superRefine((value, ctx) => {
    const length = codePointLength(value);
    if (length < min) {
      ctx.addIssue({
        code: 'too_small',
        origin: 'string',
        minimum: min,
        inclusive: true,
        input: value,
      });
    } else if (length > max) {
      ctx.addIssue({
        code: 'too_big',
        origin: 'string',
        maximum: max,
        inclusive: true,
        input: value,
      });
    }
  });
}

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
