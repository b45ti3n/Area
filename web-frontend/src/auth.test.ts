import { describe, expect, it, vi } from 'vitest';
import { createAuth } from './auth';

describe('auth (temporary session store)', () => {
  it('logs in and out, and tells subscribers', async () => {
    const auth = createAuth(sessionStorage);
    const listener = vi.fn<() => void>();
    auth.subscribe(listener);

    expect(auth.isAuthenticated()).toBe(false);
    await auth.login('eva', 'secret');
    expect(auth.isAuthenticated()).toBe(true);
    auth.logout();
    expect(auth.isAuthenticated()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('does not store the password', async () => {
    await createAuth(sessionStorage).login('eva', 'secret');
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('secret');
  });
});
