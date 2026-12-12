import {
  ConflictException,
  HttpException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { ApiError } from '../errors/api-error.js';
import { ProblemDetailsFilter } from './problem-details.filter.js';

const TRACE_ID = '3f0c8a52-6b1e-4d7a-9c2f-1a2b3c4d5e6f';

/** What the filter answers to `exception`: status, content type and body. */
function answer(exception: unknown) {
  const sent: { status?: number; type?: string; body?: unknown } = {};
  const response = {
    status(status: number) {
      sent.status = status;
      return this;
    },
    type(type: string) {
      sent.type = type;
      return this;
    },
    json(body: unknown) {
      sent.body = body;
      return this;
    },
  };
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ id: TRACE_ID }),
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;
  new ProblemDetailsFilter().catch(exception, host);
  return sent;
}

describe('ProblemDetailsFilter', () => {
  let logged: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logged = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    logged.mockRestore();
  });

  it('answers an ApiError as it is, in problem+json', () => {
    expect(
      answer(new ApiError(409, 'email_taken', 'Taken', { field: 'email' })),
    ).toEqual({
      status: 409,
      type: 'application/problem+json',
      body: {
        status: 409,
        code: 'email_taken',
        title: 'Taken',
        field: 'email',
      },
    });
  });

  it('gives a 4xx of the table its code', () => {
    expect(answer(new NotFoundException()).body).toEqual({
      status: 404,
      code: 'not_found',
      title: 'Not found',
    });
  });

  it.each([
    [new ConflictException(), 409, 'conflict', 'Conflict'],
    [new HttpException('x', 410), 410, 'gone', 'Gone'],
    [new HttpException('x', 406), 406, 'not_acceptable', 'Not Acceptable'],
    [new HttpException('x', 418), 418, 'i_m_a_teapot', "I'm a Teapot"],
    [new HttpException('x', 499), 499, 'client_error', 'Request refused'],
  ])(
    'gives another 4xx a code that says the same as its status (%#)',
    (exception, status, code, title) => {
      expect(answer(exception).body).toEqual({ status, code, title });
      expect(logged).not.toHaveBeenCalled();
    },
  );

  it('uses the status of a body parser error', () => {
    const tooLarge = Object.assign(new Error('request entity too large'), {
      status: 413,
      expose: true,
    });
    expect(answer(tooLarge).body).toEqual({
      status: 413,
      code: 'payload_too_large',
      title: 'Request body is too large',
    });
  });

  it.each([
    ['an unexpected error', new Error('boom')],
    ['a 5xx HttpException', new HttpException('down', 503)],
    ['an HttpException that is no error', new HttpException('moved', 302)],
    [
      'an error whose status is not to be shown',
      Object.assign(new Error('x'), { status: 400 }),
    ],
  ])('answers %s with a logged 500 internal_error', (_, exception) => {
    expect(answer(exception).body).toEqual({
      status: 500,
      code: 'internal_error',
      title: 'Internal server error',
      traceId: TRACE_ID,
    });
    expect(logged).toHaveBeenCalledOnce();
  });
});
