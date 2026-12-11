import { z } from 'zod';

/**
 * The environment of OAuth connections, read by the API (to connect services) and by the
 * worker (to act with the tokens). Spread into each app's env schema.
 */
export const oauthEnvShape = {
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
};

const oauthEnvSchema = z.object(oauthEnvShape);

export type OAuthEnv = z.infer<typeof oauthEnvSchema>;
