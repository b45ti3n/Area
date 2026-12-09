import type { INestApplication } from '@nestjs/common';

/** What the app needs besides its modules. Shared by `main.ts` and the e2e tests. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api/v1');
}
