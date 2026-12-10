import type { Request } from 'express';

/** The signed-in user, set by `AuthGuard` on every route that isn't `@Public()`. */
export interface AuthenticatedUser {
  id: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}
