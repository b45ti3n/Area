import { vi } from 'vitest';
import type { AuthService } from '../auth/service';

type Fake = {
  [K in keyof AuthService]: ReturnType<typeof vi.fn<AuthService[K]>>;
};

/**
 * An AuthService for tests: every call succeeds unless overridden, and every
 * method is a spy. This is not a fake server: it stands for the interface.
 */
export function createFakeAuthService(overrides: Partial<Fake> = {}): Fake {
  let n = 0;
  const tokens = () =>
    Promise.resolve({ accessToken: `access-${++n}`, expiresIn: 900 });
  return {
    register: vi.fn<AuthService['register']>(() => Promise.resolve()),
    verifyEmail: vi.fn<AuthService['verifyEmail']>(() => Promise.resolve()),
    login: vi.fn<AuthService['login']>(tokens),
    refresh: vi.fn<AuthService['refresh']>(tokens),
    logout: vi.fn<AuthService['logout']>(() => Promise.resolve()),
    providers: vi.fn<AuthService['providers']>(() => Promise.resolve([])),
    authorizeProvider: vi.fn<AuthService['authorizeProvider']>(() =>
      Promise.resolve('https://accounts.example/authorize'),
    ),
    exchangeCode: vi.fn<AuthService['exchangeCode']>(tokens),
    ...overrides,
  };
}
