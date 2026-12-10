import {
  AuthError,
  type AuthErrorCode,
  type AuthService,
  type FieldError,
  type SignInProvider,
  type Tokens,
} from './service';

const KNOWN_CODES = new Set<string>([
  'invalid_credentials',
  'email_not_verified',
  'invalid_token',
  'invalid_code',
  'invalid_refresh_token',
  'validation_failed',
  'rate_limited',
] satisfies AuthErrorCode[]);

interface Problem {
  code?: unknown;
  errors?: unknown;
}

async function toAuthError(response: Response): Promise<AuthError> {
  if (response.status === 404) return new AuthError('not_connected');
  const problem = (await response.json().catch(() => ({}))) as Problem;
  const code =
    typeof problem.code === 'string' && KNOWN_CODES.has(problem.code)
      ? (problem.code as AuthErrorCode)
      : 'unknown';
  const fieldErrors = Array.isArray(problem.errors)
    ? (problem.errors as FieldError[])
    : [];
  return new AuthError(code, fieldErrors);
}

function toTokens(body: unknown): Tokens {
  const { accessToken, expiresIn } = (body ?? {}) as Partial<Tokens>;
  if (typeof accessToken !== 'string' || typeof expiresIn !== 'number') {
    throw new AuthError('unknown');
  }
  return { accessToken, expiresIn };
}

/**
 * AuthService over the server's `/auth` routes (docs/api.md, sections 3 and 4).
 * The refresh token never reaches this code: the server sets it as an httpOnly
 * cookie, which the browser sends back because requests use
 * `credentials: 'include'`. A route the server doesn't have yet (404) fails
 * with `not_connected`.
 *
 * @param baseUrl API base URL without a trailing slash, e.g. `/api/v1`.
 * @param fetchImpl `fetch` to use; tests pass a fake one.
 */
export function createHttpAuthService(
  baseUrl: string,
  fetchImpl: typeof fetch = (...args) => fetch(...args),
): AuthService {
  const call = async (
    method: 'GET' | 'POST',
    path: string,
    body?: unknown,
  ): Promise<unknown> => {
    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        method,
        credentials: 'include',
        headers:
          body === undefined
            ? undefined
            : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new AuthError('network');
    }
    if (!response.ok) throw await toAuthError(response);
    return response.status === 204
      ? undefined
      : response.json().catch(() => undefined);
  };

  return {
    async register(input) {
      await call('POST', '/auth/register', input);
    },
    async verifyEmail(token) {
      await call('POST', '/auth/verify-email', { token });
    },
    async login(email, password) {
      return toTokens(
        await call('POST', '/auth/login', { email, password, client: 'web' }),
      );
    },
    async refresh() {
      return toTokens(await call('POST', '/auth/refresh'));
    },
    async logout() {
      await call('POST', '/auth/logout');
    },
    async providers() {
      const list = await call('GET', '/auth/providers');
      return Array.isArray(list) ? (list as SignInProvider[]) : [];
    },
    async authorizeProvider(providerId) {
      const body = (await call(
        'POST',
        `/auth/oidc/${encodeURIComponent(providerId)}/authorize`,
        { client: 'web' },
      )) as { authorizationUrl?: unknown } | undefined;
      if (typeof body?.authorizationUrl !== 'string') {
        throw new AuthError('unknown');
      }
      return body.authorizationUrl;
    },
    async exchangeCode(code) {
      return toTokens(await call('POST', '/auth/oidc/exchange', { code }));
    },
  };
}
