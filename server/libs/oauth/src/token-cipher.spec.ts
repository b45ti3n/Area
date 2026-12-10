import { randomBytes } from 'node:crypto';
import { decrypt, encrypt } from './token-cipher.js';

describe('token cipher', () => {
  const key = randomBytes(32);
  const token = 'ya29.fake-access-token';

  it('decrypts back to the original token', () => {
    expect(decrypt(encrypt(token, key), key)).toBe(token);
  });

  it('gives a different result each time for the same token', () => {
    expect(encrypt(token, key)).not.toBe(encrypt(token, key));
  });

  it('does not contain the token in clear text', () => {
    expect(encrypt(token, key)).not.toContain(token);
  });

  it('fails when the stored value was modified', () => {
    const [iv, tag, encrypted] = encrypt(token, key).split('.');
    const tampered = Buffer.from(encrypted ?? '', 'base64');
    tampered[0] = (tampered[0] ?? 0) ^ 1;
    const payload = `${iv}.${tag}.${tampered.toString('base64')}`;
    expect(() => decrypt(payload, key)).toThrow();
  });

  it('fails with the wrong key', () => {
    expect(() => decrypt(encrypt(token, key), randomBytes(32))).toThrow();
  });

  it('rejects a value with the wrong format', () => {
    expect(() => decrypt('not-encrypted', key)).toThrow(
      'Invalid encrypted token format',
    );
  });
});
