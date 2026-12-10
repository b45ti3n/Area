import { randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';

/** Name of the key in TOKEN_ENCRYPTION_KEY, stored in `key_id` next to each encrypted token. */
export const TOKEN_KEY_ID = 'k1';

export function encrypt(plaintext: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf-8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}.${tag.toString('base64')}.${encrypted.toString('base64')}`;
}

export function decrypt(payload: string, key: Buffer): string {
  const [iv, tag, encrypted] = payload.split('.');
  if (iv === undefined || tag === undefined || encrypted === undefined) {
    throw new Error('Invalid encrypted token format');
  }

  const decipher = createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(iv, 'base64'),
  );
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encrypted, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf-8');
}
