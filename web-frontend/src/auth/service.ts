/**
 * What the web client needs from the server to sign users in, following the
 * contract in docs/api.md (sections 3 and 4). Pages only talk to this
 * interface, so plugging in the real HTTP calls later changes no page.
 */
export interface Tokens {
  /** JWT sent as `Authorization: Bearer …`. Kept in memory only. */
  accessToken: string;
  /** Lifetime of the access token, in seconds. */
  expiresIn: number;
}

export interface SignInProvider {
  id: string;
  name: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  locale: string;
}

export interface AuthService {
  /** POST /auth/register: always succeeds for a valid body (202). */
  register(input: RegisterInput): Promise<void>;
  /** POST /auth/verify-email. Fails with `invalid_token`. */
  verifyEmail(token: string): Promise<void>;
  /** POST /auth/login. Fails with `invalid_credentials` or `email_not_verified`. */
  login(email: string, password: string): Promise<Tokens>;
  /** POST /auth/refresh: the refresh token travels in an httpOnly cookie. */
  refresh(): Promise<Tokens>;
  /** POST /auth/logout. Never fails. */
  logout(): Promise<void>;
  /** GET /auth/providers: the "Sign in with…" buttons to show. */
  providers(): Promise<SignInProvider[]>;
  /** POST /auth/oidc/{provider}/authorize: the provider URL to open. */
  authorizeProvider(providerId: string): Promise<string>;
  /** POST /auth/oidc/exchange: swap the one-time code for tokens. Fails with `invalid_code`. */
  exchangeCode(code: string): Promise<Tokens>;
}

/** Error `code`s from docs/api.md that the auth pages handle, plus client-side ones. */
export type AuthErrorCode =
  | 'invalid_credentials'
  | 'email_not_verified'
  | 'invalid_token'
  | 'invalid_code'
  | 'invalid_refresh_token'
  | 'validation_failed'
  | 'rate_limited'
  /** The server's auth routes are not connected yet. */
  | 'not_connected'
  /** The server could not be reached. */
  | 'network'
  | 'unknown';

/** A field problem from a `422 validation_failed` answer. */
export interface FieldError {
  /** JSON Pointer to the field, e.g. "/password". */
  path: string;
  code: string;
  params?: Record<string, unknown>;
}

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly fieldErrors: FieldError[];

  constructor(code: AuthErrorCode, fieldErrors: FieldError[] = []) {
    super(code);
    this.name = 'AuthError';
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

/** The error code of anything thrown by an AuthService call. */
export function authErrorCode(error: unknown): AuthErrorCode {
  return error instanceof AuthError ? error.code : 'unknown';
}
