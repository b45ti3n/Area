import { existsSync } from 'node:fs';

/**
 * Points the app at the test database. Values already in the environment (CI) win over
 * server/.env. Refuses any database whose name doesn't end in `_test`, because the tests
 * empty it.
 */
export function loadTestEnv(): string {
  if (existsSync('.env')) process.loadEnvFile('.env');

  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error('TEST_DATABASE_URL is missing: see server/.env.example');
  }
  if (!new URL(url).pathname.endsWith('_test')) {
    throw new Error(
      'TEST_DATABASE_URL must name a database ending in _test: the e2e tests empty it',
    );
  }

  process.env.DATABASE_URL = url;
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET ??= 'e2e-secret-of-at-least-32-characters';
  process.env.TOKEN_ENCRYPTION_KEY ??= Buffer.alloc(32, 1).toString('base64');
  process.env.WEB_URL ??= 'http://localhost:8081';
  process.env.MAIL_FROM ??= 'AREA <no-reply@localhost>';
  process.env.GOOGLE_CLIENT_ID ??= 'test-google-client-id';
  process.env.GOOGLE_CLIENT_SECRET ??= 'test-google-client-secret';
  return url;
}
