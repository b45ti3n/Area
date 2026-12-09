import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    /** Signs the access tokens (HS256). */
    JWT_SECRET: z.string().min(32),
    /** Origin of the web client, used in the links sent by email. */
    WEB_URL: z.url().transform((url) => url.replace(/\/+$/, '')),
    MAIL_FROM: z.string().min(1),
    /** SMTP server. Without it, outside production, emails are written to the log. */
    SMTP_URL: z.url({ protocol: /^smtps?$/ }).optional(),
  })
  .refine(
    (env) => env.NODE_ENV !== 'production' || env.SMTP_URL !== undefined,
    {
      path: ['SMTP_URL'],
      message: 'SMTP_URL is required in production',
    },
  );

export type Env = z.infer<typeof envSchema>;

/** For `ConfigModule.forRoot({ validate })`: the app refuses to start with a wrong environment. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
