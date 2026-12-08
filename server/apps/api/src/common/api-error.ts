/** One problem of a `422 validation_failed`, pointing to the field with a JSON Pointer. */
export interface FieldError {
  path: string;
  code: string;
  params?: Record<string, unknown>;
}

/**
 * An error the client is meant to handle, sent as `application/problem+json` (RFC 9457).
 * Clients choose their message from `code`; `title` and `detail` are for developers.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly title: string,
    readonly extra: { detail?: string; errors?: FieldError[] } = {},
  ) {
    super(`${code}: ${title}`);
    this.name = 'ApiError';
  }

  static unauthenticated(): ApiError {
    return new ApiError(
      401,
      'unauthenticated',
      'Missing, invalid or expired access token',
    );
  }
}
