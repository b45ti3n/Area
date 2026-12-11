import { randomBytes } from 'node:crypto';
import type { ConfigService } from '@nestjs/config';
import type { OAuthEnv } from './oauth.env.js';

/** A ConfigService for unit tests, with a random encryption key. */
export function testOAuthConfig(): ConfigService<OAuthEnv, true> {
  const values: OAuthEnv = {
    TOKEN_ENCRYPTION_KEY: randomBytes(32),
    GOOGLE_CLIENT_ID: 'client-id',
    GOOGLE_CLIENT_SECRET: 'client-secret',
  };
  return {
    get: (key: keyof OAuthEnv) => values[key],
  } as unknown as ConfigService<OAuthEnv, true>;
}
