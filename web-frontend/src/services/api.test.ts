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

  it('asks for the choices of a param with the params they depend on', async () => {
    const choices = [{ value: '222', label: '#general' }];
    const { services, lastRequest } = apiAnswering(Response.json(choices));

    await expect(
      services.options('discord', 'channels', { guildId: '111' }),
    ).resolves.toEqual(choices);
    expect(lastRequest().method).toBe('GET');
    expect(lastRequest().url).toMatch(
      /\/services\/discord\/options\/channels\?guildId=111$/,
    );
  });

  it.each([
    [409, 'connection_required'],
    [403, 'forbidden'],
    [422, 'validation_failed'],
    [502, 'provider_error'],
  ] as const)(
    'reports a %i %s on choices with its code',
    async (status, code) => {
      const { services } = apiAnswering(problem(status, { code }));
      expect(
        (await errorOf(services.options('discord', 'guilds', {}))).code,
      ).toBe(code);
    },
  );

  it('reports an unknown service as not_found', async () => {
    const { services } = apiAnswering(problem(404, { code: 'not_found' }));
    expect((await errorOf(services.authorizeConnection('nope'))).code).toBe(
      'not_found',
    );
  });

  it('treats disconnecting a service with no connection as done', async () => {
    const { services } = apiAnswering(problem(404, { code: 'not_found' }));
    await expect(services.disconnect('gmail')).resolves.toBeUndefined();
  });

  it('reports an unreachable server as network', async () => {
    const { services } = apiAnswering(new TypeError('Failed to fetch'));
    expect((await errorOf(services.states())).code).toBe('network');
  });

  it('reports a server error as unknown', async () => {
    const { services } = apiAnswering(problem(500, { code: 'internal_error' }));
    expect((await errorOf(services.states())).code).toBe('unknown');
  });
});
