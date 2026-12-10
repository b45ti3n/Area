import { createEnvValidator, nodeEnvSchema, portSchema } from '@app/shared';
import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: nodeEnvSchema,
    /** Port of the HTTP API. 8080 is the one the clients expect. */
    API_PORT: portSchema(8080),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    /** Signs the access tokens (HS256). */
    JWT_SECRET: z.string().min(32),
    /** Encrypts the third-party OAuth tokens at rest (AES-256-GCM): 32 bytes, written in base64. */
    TOKEN_ENCRYPTION_KEY: z
      .string()
      .transform((value) => Buffer.from(value, 'base64'))
      .refine((key) => key.length === 32, {
        message: 'TOKEN_ENCRYPTION_KEY must be 32 bytes encoded in base64',
      }),
    /** OAuth client of the Google Cloud project, used to connect Gmail. */
    GOOGLE_CLIENT_ID: z.string().min(1),
    /** Secret of that OAuth client. */
    GOOGLE_CLIENT_SECRET: z.string().min(1),
    /** Public origin of this API, used in the OAuth redirect URIs given to providers. */
    API_URL: z
      .url()
      .default('http://localhost:8080')
      .transform((url) => url.replace(/\/+$/, '')),
    /** Origin of the web client, used in the links sent by email. */
    WEB_URL: z.url().transform((url) => url.replace(/\/+$/, '')),
    MAIL_FROM: z.string().min(1),
    /** SMTP server. Without it, outside production, emails are written to the log. */
    SMTP_URL: z.url({ protocol: /^smtps?$/ }).optional(),
    /**
     * STARTTLS on `smtp://`: `required` refuses a server without it, `opportunistic`
     * upgrades when offered (Mailpit in Docker has no TLS), `never` stays in plaintext.
     * Unset: `required`, except `opportunistic` for localhost.
     */
    SMTP_STARTTLS: z.enum(['required', 'opportunistic', 'never']).optional(),
  })
  .refine(
    (env) => env.NODE_ENV !== 'production' || env.SMTP_URL !== undefined,
    {
      path: ['SMTP_URL'],
      message: 'SMTP_URL is required in production',
    },
  );

export type Env = z.infer<typeof envSchema>;

export const validateEnv = createEnvValidator(envSchema);
