import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiError } from '../exceptions/api-error.js';

const CODE_BY_STATUS: Record<number, { code: string; title: string }> = {
  400: { code: 'bad_request', title: 'Request is not valid' },
  401: {
    code: 'unauthenticated',
    title: 'Missing, invalid or expired access token',
  },
  403: { code: 'forbidden', title: 'Not allowed' },
  404: { code: 'not_found', title: 'Not found' },
  405: { code: 'method_not_allowed', title: 'Method not allowed' },
  413: { code: 'payload_too_large', title: 'Request body is too large' },
  415: { code: 'unsupported_media_type', title: 'Unsupported content type' },
  429: { code: 'rate_limited', title: 'Too many requests' },
};

const INTERNAL_ERROR = {
  code: 'internal_error',
  title: 'Internal server error',
};

/**
 * Turns every error into `application/problem+json` with a stable `code`.
 * Unexpected errors become `500 internal_error`, logged, with nothing internal in the body.
 */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const body = this.toProblem(exception);
    response.status(body.status).type('application/problem+json').json(body);
  }

  private toProblem(
    exception: unknown,
  ): { status: number; code: string; title: string } & Record<string, unknown> {
    if (exception instanceof ApiError) {
      return {
        status: exception.status,
        code: exception.code,
        title: exception.title,
        ...exception.extra,
      };
    }

    // Body parser errors (malformed JSON, body too large) carry their HTTP status.
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : httpStatusOf(exception);
    if (status !== undefined && status < 500) {
      return { status, ...(CODE_BY_STATUS[status] ?? CODE_BY_STATUS[400]) };
    }

    this.logger.error(
      exception instanceof Error
        ? (exception.stack ?? exception.message)
        : String(exception),
    );
    return { status: 500, ...INTERNAL_ERROR };
  }
}

function httpStatusOf(exception: unknown): number | undefined {
  if (typeof exception !== 'object' || exception === null) return undefined;
  const { status, expose } = exception as {
    status?: unknown;
    expose?: unknown;
  };
  return typeof status === 'number' && expose === true ? status : undefined;
}
