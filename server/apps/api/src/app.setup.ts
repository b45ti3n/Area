import { type INestApplication, RequestMethod } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './config/env.validation.js';
import { HEALTH_PATHS } from './modules/health/health.controller.js';

/** What the app needs besides its modules. Shared by `main.ts` and the e2e tests. */
export function configureApp(app: INestApplication): void {
  // Health checks are not versioned: whatever the API version, they stay where they are.
  app.setGlobalPrefix('api/v1', {
    exclude: [{ path: HEALTH_PATHS.live, method: RequestMethod.GET }],
  });

  // The web client runs on another origin (WEB_URL) and sends the refresh cookie
  // (`credentials: 'include'`). Only that origin is allowed: for any other, the
  // response has no Access-Control-Allow-Origin and the browser blocks it.
  // The mobile client isn't a browser, so CORS doesn't apply to it.
  const webUrl = app
    .get(ConfigService<Env, true>)
    .get('WEB_URL', { infer: true });
  app.enableCors({ origin: [webUrl], credentials: true });
}
