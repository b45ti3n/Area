/**
 * One problem of a `422 validation_failed` or `workflow_invalid`, pointing to the field with
 * a JSON Pointer. `nodeId` names the workflow node the problem is in, when there is one.
 */
export interface FieldError {
  path: string;
  nodeId?: string;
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
    /** Added to the body as is: `detail`, `errors`, or members specific to the `code`. */
    readonly extra: {
      detail?: string;
      errors?: FieldError[];
      [member: string]: unknown;
    } = {},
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

  static notFound(): ApiError {
    return new ApiError(404, 'not_found', 'Not found');
  }
}
