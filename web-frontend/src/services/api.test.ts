import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from '../api/client';
import { createServicesApi, ServicesError } from './api';

function apiAnswering(response: Response | Error) {
  const fetchMock = vi.fn<(request: Request) => Promise<Response>>(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  const services = createServicesApi(createApiClient({ fetch: fetchMock }));
  const lastRequest = () => fetchMock.mock.calls.at(-1)![0];
  return { services, lastRequest };
}

const problem = (status: number, body: object) =>
  new Response(JSON.stringify({ status, ...body }), {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  });

async function errorOf(promise: Promise<unknown>) {
  const error = await promise.then(
    () => null,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ServicesError);
  return error as ServicesError;
}

describe('createServicesApi', () => {
  it('asks for the catalogue in the language of the page', async () => {
    const catalog = { version: '1.0.0', services: [] };
    const { services, lastRequest } = apiAnswering(Response.json(catalog));

    await expect(services.catalog('fr')).resolves.toEqual(catalog);
    expect(lastRequest().url).toMatch(/\/catalog$/);
    expect(lastRequest().headers.get('Accept-Language')).toBe('fr');
  });

  it('asks for the provider URL as the web client', async () => {
    const { services, lastRequest } = apiAnswering(
      Response.json({ authorizationUrl: 'https://accounts.example/x' }),
    );

    await expect(services.authorizeConnection('gmail')).resolves.toBe(
      'https://accounts.example/x',
    );
    expect(lastRequest().method).toBe('POST');
    expect(lastRequest().url).toMatch(
      /\/services\/gmail\/connection\/authorize$/,
    );
    expect(await lastRequest().json()).toEqual({ client: 'web' });
  });

  it('reports a route the server does not have yet as not_connected', async () => {
    const { services } = apiAnswering(problem(404, { code: 'not_found' }));
    expect((await errorOf(services.states())).code).toBe('not_connected');
  });

  it('keeps the workflows that block an unsubscription', async () => {
    const { services, lastRequest } = apiAnswering(
      problem(409, { code: 'service_in_use', workflowIds: ['w1'] }),
    );

    const error = await errorOf(services.unsubscribe('timer'));
    expect(lastRequest().method).toBe('DELETE');
    expect(error.code).toBe('service_in_use');
    expect(error.workflowIds).toEqual(['w1']);
  });

  it('treats disconnecting a service with no connection as done', async () => {
    const { services } = apiAnswering(problem(404, { code: 'not_found' }));
    await expect(services.disconnect('gmail')).resolves.toBeUndefined();
  });

  it('reports an unreachable server as network', async () => {
    const { services } = apiAnswering(new TypeError('Failed to fetch'));
    expect((await errorOf(services.subscribe('timer'))).code).toBe('network');
  });

  it('reports a server error as unknown', async () => {
    const { services } = apiAnswering(problem(500, { code: 'internal_error' }));
    expect((await errorOf(services.states())).code).toBe('unknown');
  });
});
