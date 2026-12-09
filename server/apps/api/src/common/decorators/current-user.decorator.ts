import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { ApiError } from '../exceptions/api-error.js';
import type {
  AuthenticatedRequest,
  AuthenticatedUser,
} from '../interfaces/authenticated-request.interface.js';

/** The user `AuthGuard` signed in. Only on routes that aren't `@Public()`. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user) throw ApiError.unauthenticated();
    return user;
  },
);
