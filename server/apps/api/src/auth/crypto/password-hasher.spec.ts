import { PasswordHasher } from './password-hasher.js';

describe('PasswordHasher', () => {
  const hasher = new PasswordHasher();

  it('hashes with argon2id at the OWASP parameters, with a random salt', async () => {
    const first = await hasher.hash('correct horse battery');
    const second = await hasher.hash('correct horse battery');

    expect(first).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(first).not.toBe(second);
  });

  it('verifies the right password and rejects a wrong one', async () => {
    const hash = await hasher.hash('correct horse battery');

    await expect(hasher.verify(hash, 'correct horse battery')).resolves.toBe(
      true,
    );
    await expect(hasher.verify(hash, 'correct horse battery!')).resolves.toBe(
      false,
    );
  });

  it('rejects a stored hash it cannot read, instead of throwing', async () => {
    await expect(hasher.verify('not-a-hash', 'whatever')).resolves.toBe(false);
  });

  it('spends the work of a verification when there is nothing to verify', async () => {
    await expect(hasher.verifyNothing('whatever')).resolves.toBeUndefined();
  });
});
