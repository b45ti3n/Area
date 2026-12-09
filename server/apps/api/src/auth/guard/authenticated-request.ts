import type { Request } from 'express';

/** The claims of an access token. */
export interface AccessTokenPayload {
  sub: string;
}

/** The signed-in user, set by `AuthGuard` on every route that isn't `@Public()`. */
export interface AuthenticatedUser {
  id: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}
