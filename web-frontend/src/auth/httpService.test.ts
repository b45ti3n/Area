import { describe, expect, it, vi } from 'vitest';
import { createHttpAuthService } from './httpService';
import { AuthError } from './service';

const problem = (status: number, body: object) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  });

function serviceAnswering(response: Response | Error) {
  const fetchImpl = vi.fn<typeof fetch>(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  const service = createHttpAuthService('/api/v1', fetchImpl);
  const lastCall = () => {
    const [url, init] = fetchImpl.mock.calls.at(-1)!;
    return {
      url,
      method: init?.method,
      credentials: init?.credentials,
      body: init?.body ? JSON.parse(init.body as string) : undefined,
    };
  };
  return { service, lastCall };
}

async function errorOf(promise: Promise<unknown>) {
  const error = await promise.then(
    () => null,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(AuthError);
  return error as AuthError;
}

describe('createHttpAuthService', () => {
  it('signs in as the web client and returns the access token', async () => {
    const { service, lastCall } = serviceAnswering(
      Response.json({ accessToken: 'jwt', expiresIn: 900 }),
    );

    await expect(service.login('ada@example.com', 'secret')).resolves.toEqual({
      accessToken: 'jwt',
      expiresIn: 900,
    });
    expect(lastCall()).toEqual({
      url: '/api/v1/auth/login',
      method: 'POST',
      credentials: 'include',
      body: { email: 'ada@example.com', password: 'secret', client: 'web' },
    });
  });

  it('sends the registration and the email token', async () => {
    const { service, lastCall } = serviceAnswering(Response.json({}));
    await service.register({
      email: 'ada@example.com',
      password: 'long enough',
      locale: 'fr',
    });
    expect(lastCall().url).toBe('/api/v1/auth/register');
    expect(lastCall().body).toEqual({
      email: 'ada@example.com',
      password: 'long enough',
      locale: 'fr',
    });

    const verify = serviceAnswering(new Response(null, { status: 204 }));
    await verify.service.verifyEmail('tok');
    expect(verify.lastCall().url).toBe('/api/v1/auth/verify-email');
    expect(verify.lastCall().body).toEqual({ token: 'tok' });
  });

  it('turns the error code of a problem into an AuthError', async () => {
    const { service } = serviceAnswering(
      problem(401, { status: 401, code: 'invalid_credentials' }),
    );
    expect((await errorOf(service.login('a@b.c', 'x'))).code).toBe(
      'invalid_credentials',
    );
  });

  it('keeps the field errors of a 422', async () => {
    const errors = [
      { path: '/password', code: 'too_short', params: { min: 10 } },
    ];
    const { service } = serviceAnswering(
      problem(422, { status: 422, code: 'validation_failed', errors }),
    );
    const error = await errorOf(
      service.register({ email: 'a@b.c', password: 'x', locale: 'en' }),
    );
    expect(error.code).toBe('validation_failed');
    expect(error.fieldErrors).toEqual(errors);
  });

  it('reports a route the server does not have yet as not_connected', async () => {
    const { service } = serviceAnswering(
      problem(404, { status: 404, code: 'not_found' }),
    );
    expect((await errorOf(service.refresh())).code).toBe('not_connected');
  });

  it('reports unknown codes and server errors as unknown', async () => {
    const { service } = serviceAnswering(
      problem(500, { status: 500, code: 'internal_error' }),
    );
    expect((await errorOf(service.login('a@b.c', 'x'))).code).toBe('unknown');
  });

  it('reports an unreachable server as network', async () => {
    const { service } = serviceAnswering(new TypeError('Failed to fetch'));
    expect((await errorOf(service.login('a@b.c', 'x'))).code).toBe('network');
  });

  it('asks for the provider URL as the web client', async () => {
    const { service, lastCall } = serviceAnswering(
      Response.json({ authorizationUrl: 'https://accounts.example/auth' }),
    );
    await expect(service.authorizeProvider('google')).resolves.toBe(
      'https://accounts.example/auth',
    );
    expect(lastCall().url).toBe('/api/v1/auth/oidc/google/authorize');
    expect(lastCall().body).toEqual({ client: 'web' });
  });
});
