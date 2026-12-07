import { describe, expect, it, vi } from 'vitest';
import { config } from '../config';
import { createApiClient } from './client';

describe('createApiClient', () => {
  it('calls the configured API base URL and sends the session cookie', async () => {
    const fetchMock = vi.fn<(request: Request) => Promise<Response>>(
      async () => new Response('Hello World!', { status: 200 }),
    );
    const client = createApiClient({ fetch: fetchMock });

    const { response } = await client.GET('/', { parseAs: 'text' });

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
    const request = fetchMock.mock.calls[0][0];
    expect(request.url).toBe(`${config.apiBaseUrl}/`);
    expect(request.method).toBe('GET');
    expect(request.credentials).toBe('include');
  });
});
