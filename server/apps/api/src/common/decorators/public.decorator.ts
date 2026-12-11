import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'auth:isPublic';

/**
 * Opens a route or a controller to requests without an access token. Every other route
 * needs one: the global `AuthGuard` closes them by default.
 */
export const Public = () => SetMetadata(IS_PUBLIC, true);
