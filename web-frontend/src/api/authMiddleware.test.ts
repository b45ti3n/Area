import createClient from 'openapi-fetch';
import { describe, expect, it, vi } from 'vitest';
import { createAuthMiddleware, type TokenSource } from './authMiddleware';
import { createErrorMiddleware, type ApiErrorHandlers } from './errors';

type AnyClient = { GET: (path: string) => Promise<{ response: Response }> };

function setup({ refreshWorks }: { refreshWorks: boolean }) {
  let token = 'old-token';
  const tokens: TokenSource = {
    getAccessToken: () => token,
    refresh: vi.fn<TokenSource['refresh']>(async () => {
      if (!refreshWorks) return false;
      token = 'new-token';
      return true;
    }),
  };
  // The server accepts only the new token.
  const server = vi.fn<typeof fetch>(async (input) =>
    (input as Request).headers.get('Authorization') === 'Bearer new-token'
      ? Response.json({ ok: true })
      : new Response(null, { status: 401 }),
  );
  const handlers = {
    onUnauthorized: vi.fn<ApiErrorHandlers['onUnauthorized']>(),
    onError: vi.fn<ApiErrorHandlers['onError']>(),
  };
  const client = createClient({ baseUrl: 'http://api.test', fetch: server });
  // Registered first, so its onResponse sees the final answer.
  client.use(createErrorMiddleware(handlers));
  client.use(createAuthMiddleware(tokens, server));
  return { client: client as unknown as AnyClient, tokens, server, handlers };
}

describe('createAuthMiddleware', () => {
  it('sends the access token', async () => {
    const { client, server } = setup({ refreshWorks: true });
    await client.GET('/workflows');
    expect(
      (server.mock.calls[0]![0] as Request).headers.get('Authorization'),
    ).toBe('Bearer old-token');
  });

  it('refreshes once and replays the request after a 401', async () => {
    const { client, tokens, server, handlers } = setup({ refreshWorks: true });
    const { response } = await client.GET('/workflows');

    expect(response.status).toBe(200);
    expect(tokens.refresh).toHaveBeenCalledOnce();
    expect(server).toHaveBeenCalledTimes(2);
    expect(handlers.onUnauthorized).not.toHaveBeenCalled();
  });

  it('sends the user to sign in when the refresh fails', async () => {
    const { client, handlers } = setup({ refreshWorks: false });
    const { response } = await client.GET('/workflows');

    expect(response.status).toBe(401);
    expect(handlers.onUnauthorized).toHaveBeenCalledOnce();
  });

  it('does not refresh on /auth routes', async () => {
    const { client, tokens } = setup({ refreshWorks: true });
    await client.GET('/auth/login');
    expect(tokens.refresh).not.toHaveBeenCalled();
  });
});
