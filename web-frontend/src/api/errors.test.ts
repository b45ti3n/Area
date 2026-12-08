import createClient from 'openapi-fetch';
import { describe, expect, it, vi } from 'vitest';
import type { paths } from './schema';
import { createErrorMiddleware, type ApiErrorHandlers } from './errors';

function clientReturning(fetchImpl: () => Promise<Response>) {
  const handlers = {
    onUnauthorized: vi.fn<ApiErrorHandlers['onUnauthorized']>(),
    onError: vi.fn<ApiErrorHandlers['onError']>(),
  };
  const client = createClient<paths>({
    baseUrl: 'http://api.test',
    fetch: fetchImpl,
  });
  client.use(createErrorMiddleware(handlers));
  return { client, handlers };
}

// Any path works: the middleware does not look at it.
const request = (client: ReturnType<typeof clientReturning>['client']) =>
  (client as unknown as { GET: (path: string) => Promise<unknown> }).GET(
    '/anything',
  );

describe('createErrorMiddleware', () => {
  it('reports a 401 as unauthorized, not as a generic error', async () => {
    const { client, handlers } = clientReturning(
      async () => new Response(null, { status: 401 }),
    );
    await request(client);
    expect(handlers.onUnauthorized).toHaveBeenCalledOnce();
    expect(handlers.onError).not.toHaveBeenCalled();
  });

  it('reports other error statuses', async () => {
    const { client, handlers } = clientReturning(
      async () => new Response(null, { status: 500 }),
    );
    await request(client);
    expect(handlers.onError).toHaveBeenCalledWith(
      expect.objectContaining({ status: 500 }),
    );
    expect(handlers.onUnauthorized).not.toHaveBeenCalled();
  });

  it('stays quiet on success', async () => {
    const { client, handlers } = clientReturning(async () =>
      Response.json({ ok: true }),
    );
    await request(client);
    expect(handlers.onError).not.toHaveBeenCalled();
    expect(handlers.onUnauthorized).not.toHaveBeenCalled();
  });

  it('reports a network failure and still throws it to the caller', async () => {
    const { client, handlers } = clientReturning(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(request(client)).rejects.toThrow('Failed to fetch');
    expect(handlers.onError).toHaveBeenCalledWith(null);
  });
});
