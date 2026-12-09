import type { Middleware } from 'openapi-fetch';

export interface ApiErrorHandlers {
  /** The server answered 401: the session is missing or expired. */
  onUnauthorized: (response: Response) => void;
  /** Any other error response (4xx/5xx), or `null` when the server was unreachable. */
  onError: (response: Response | null) => void;
}

/**
 * openapi-fetch middleware that turns failed requests into app-wide feedback.
 * It only reports: the caller still gets the response (or the thrown error)
 * and can handle it, for example to show form validation errors.
 */
export function createErrorMiddleware(handlers: ApiErrorHandlers): Middleware {
  return {
    onResponse({ response }) {
      if (response.status === 401) {
        handlers.onUnauthorized(response);
      } else if (!response.ok) {
        handlers.onError(response);
      }
    },
    onError() {
      handlers.onError(null);
      // Returning nothing lets openapi-fetch re-throw the original error.
    },
  };
}
