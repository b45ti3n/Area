import { AuthError, type AuthService, type Tokens } from './service';

/**
 * TEMPORARY stand-in until the server has its auth routes (docs/api.md).
 *
 * - login accepts any email and password, so the app stays usable;
 * - refresh works while this tab "has the cookie", so a reload keeps you
 *   signed in, like the real httpOnly refresh cookie will;
 * - everything else fails with `not_connected`, and the pages say so.
 *
 * Replace it with an HTTP implementation of AuthService; no page changes.
 */
const COOKIE_KEY = 'hooked.standInRefresh';

const tokens = (): Tokens => ({
  accessToken: 'stand-in-token',
  expiresIn: 900,
});
const notConnected = () => Promise.reject(new AuthError('not_connected'));

export function createStandInAuthService(
  storage: Storage = sessionStorage,
): AuthService {
  return {
    async login() {
      storage.setItem(COOKIE_KEY, '1');
      return tokens();
    },
    async refresh() {
      if (!storage.getItem(COOKIE_KEY))
        throw new AuthError('invalid_refresh_token');
      return tokens();
    },
    async logout() {
      storage.removeItem(COOKIE_KEY);
    },
    async providers() {
      return [];
    },
    register: notConnected,
    verifyEmail: notConnected,
    authorizeProvider: notConnected,
    exchangeCode: notConnected,
  };
}
