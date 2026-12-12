import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { DestinationStream } from 'pino';
import type { Params } from 'nestjs-pino';

/** Values never written to the logs. */
const SECRET_FIELDS = [
  'password',
  'newPassword',
  'token',
  'refreshToken',
  'accessToken',
  'passwordHash',
];

/**
 * Where secrets can appear in a log line: request and response headers, and the fields
 * above in any object logged, up to two levels deep.
 */
export const REDACTED_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
  ...SECRET_FIELDS.flatMap((field) => [field, `*.${field}`, `*.*.${field}`]),
];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The id of a request: the client's `X-Request-Id` when it is a valid UUID, otherwise a
 * new one. Sent back in the `X-Request-Id` response header.
 */
export function requestId(req: IncomingMessage, res: ServerResponse): string {
  const header = req.headers['x-request-id'];
  const id =
    typeof header === 'string' && UUID.test(header) ? header : randomUUID();
  res.setHeader('X-Request-Id', id);
  return id;
}

/**
 * Settings of `LoggerModule` from nestjs-pino, shared by the api and the worker: JSON
 * lines, pretty-printed in development only, with the request id and without secrets.
 * Tests pass `destination` to read the lines; otherwise tests log nothing.
 */
export function loggerParams(
  nodeEnv: 'development' | 'test' | 'production',
  destination?: DestinationStream,
): Params {
  const options = {
    level: nodeEnv === 'test' && !destination ? 'silent' : 'info',
    genReqId: requestId,
    redact: { paths: REDACTED_PATHS, censor: '[Redacted]' },
    transport:
      nodeEnv === 'development'
        ? { target: 'pino-pretty', options: { singleLine: true } }
        : undefined,
  };
  return { pinoHttp: destination ? [options, destination] : options };
}
