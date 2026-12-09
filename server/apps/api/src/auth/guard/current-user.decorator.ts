import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { ApiError } from '../../common/api-error.js';
import type {
  AuthenticatedRequest,
  AuthenticatedUser,
} from './authenticated-request.js';

/** The user `AuthGuard` signed in. Only on routes that aren't `@Public()`. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user) throw ApiError.unauthenticated();
    return user;
  },
);
