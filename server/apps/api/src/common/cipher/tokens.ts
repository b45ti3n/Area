import { createHash, randomBytes } from 'node:crypto';

/** A random secret sent to a client (verification link, refresh token): 32 bytes, base64url. */
export function generateToken(): string {
  return randomBytes(32).toString('base64url');
}

/** What the database keeps instead of the token: SHA-256, lower-case hexadecimal. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
