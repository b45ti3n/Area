import type { Middleware } from 'openapi-fetch';

export interface TokenSource {
  getAccessToken(): string | null;
  /** Gets a new access token; false if the user must sign in again. */
  refresh(): Promise<boolean>;
}

/**
 * Adds `Authorization: Bearer <access token>` to every request. On a 401 it
 * refreshes the access token once and replays the request; if that fails the
 * 401 goes on to the error middleware, which sends the user to /login.
 *
 * Routes under /auth are left alone: there a 401 means "wrong password" or
 * "refresh token invalid", and refreshing would loop.
 */
export function createAuthMiddleware(
  tokens: TokenSource,
  fetchImpl: typeof fetch = (input, init) => globalThis.fetch(input, init),
): Middleware {
  const replays = new Map<string, Request>();
  const isAuthRoute = (schemaPath: string) => schemaPath.startsWith('/auth/');

  return {
    onRequest({ request, schemaPath, id }) {
      const token = tokens.getAccessToken();
      if (token) request.headers.set('Authorization', `Bearer ${token}`);
      // Keep a copy: the body of the original is consumed when it is sent.
      if (!isAuthRoute(schemaPath)) replays.set(id, request.clone());
      return request;
    },

    async onResponse({ response, schemaPath, id }) {
      const replay = replays.get(id);
      replays.delete(id);
      if (response.status !== 401 || isAuthRoute(schemaPath) || !replay)
        return response;

      if (!(await tokens.refresh())) return response;
      replay.headers.set('Authorization', `Bearer ${tokens.getAccessToken()}`);
      return fetchImpl(replay);
    },

    onError({ id }) {
      replays.delete(id);
    },
  };
}
