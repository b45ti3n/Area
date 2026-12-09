import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ApiError } from '../../../common/exceptions/api-error.js';
import { AuthGuard } from './auth.guard.js';
import type { AuthenticatedRequest } from '../../../common/interfaces/authenticated-request.interface.js';
import { Public } from '../../../common/decorators/public.decorator.js';

const SECRET = 'test-secret-of-at-least-32-characters';

class OpenController {
  @Public()
  route() {}
}
class ClosedController {
  route() {}
}

function contextFor(
  controller: new () => { route(): void },
  authorization?: string,
) {
  const request = { headers: { authorization } } as AuthenticatedRequest;
  const context = {
    getHandler: () => controller.prototype.route,
    getClass: () => controller,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { context, request };
}

describe('AuthGuard', () => {
  const jwt = new JwtService({
    secret: SECRET,
    signOptions: { algorithm: 'HS256', expiresIn: 900 },
    verifyOptions: { algorithms: ['HS256'] },
  });
  const guard = new AuthGuard(jwt, new Reflector());

  it('lets a @Public() route through without a token', async () => {
    const { context } = contextFor(OpenController);
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('signs in the user of a valid token', async () => {
    const { context, request } = contextFor(
      ClosedController,
      `Bearer ${jwt.sign({ sub: 'user-1' })}`,
    );

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({ id: 'user-1' });
  });

  it.each([
    ['no Authorization header', undefined],
    ['another scheme', 'Basic dXNlcjpwYXNz'],
    ['a malformed token', 'Bearer not.a.jwt'],
    [
      'a token signed with another key',
      `Bearer ${new JwtService({ secret: 'x'.repeat(32) }).sign({ sub: 'user-1' })}`,
    ],
    [
      'an expired token',
      `Bearer ${new JwtService({ secret: SECRET }).sign({ sub: 'user-1', exp: Math.floor(Date.now() / 1000) - 10 })}`,
    ],
    ['a token without a subject', `Bearer ${jwt.sign({ role: 'admin' })}`],
    [
      'an unsigned token (alg none)',
      `Bearer ${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from('{"sub":"user-1"}').toString('base64url')}.`,
    ],
  ])('refuses %s with 401 unauthenticated', async (_case, authorization) => {
    const { context, request } = contextFor(ClosedController, authorization);

    await expect(guard.canActivate(context)).rejects.toEqual(
      ApiError.unauthenticated(),
    );
    expect(request.user).toBeUndefined();
  });
});
