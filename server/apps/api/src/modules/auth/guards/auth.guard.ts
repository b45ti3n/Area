import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ApiError } from '../../../common/exceptions/api-error.js';
import type { AuthenticatedRequest } from '../../../common/interfaces/authenticated-request.interface.js';
import type { AccessTokenPayload } from '../../../common/interfaces/jwt-payload.interface.js';
import { IS_PUBLIC } from '../../../common/decorators/public.decorator.js';

/**
 * Global guard: every route needs a valid access token (`Authorization: Bearer <jwt>`)
 * unless it is marked `@Public()`. It only checks the signature and the expiry, without
 * reading the database.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = bearerToken(request.headers.authorization);
    if (!token) throw ApiError.unauthenticated();

    let payload: Partial<AccessTokenPayload>;
    try {
      payload = await this.jwt.verifyAsync<AccessTokenPayload>(token);
    } catch {
      throw ApiError.unauthenticated();
    }
    if (typeof payload.sub !== 'string') throw ApiError.unauthenticated();

    request.user = { id: payload.sub };
    return true;
  }
}

function bearerToken(header: string | undefined): string | undefined {
  const match = /^Bearer ([^\s]+)$/i.exec(header ?? '');
  return match?.[1];
}
