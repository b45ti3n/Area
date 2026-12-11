import { applyDecorators, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { RateLimitGuard } from '../guards/rate-limit.guard.js';
import { ApiProblem } from './api-problem.decorator.js';

/**
 * Limits the route per IP and per email of the body (`RATE_LIMITS`), for the routes that
 * take an email or a password. `limits` replaces some of them for this route.
 */
export function RateLimited(limits: Parameters<typeof Throttle>[0] = {}) {
  return applyDecorators(
    UseGuards(RateLimitGuard),
    Throttle(limits),
    ApiProblem(429, '`rate_limited`; `Retry-After` says when to retry'),
  );
}
