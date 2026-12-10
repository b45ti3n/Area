import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { WorkerEnv } from './config/env.js';
import { WorkerModule } from './worker.module.js';

async function bootstrap() {
  const app = await NestFactory.create(WorkerModule);
  app.enableShutdownHooks();
  await app.listen(
    app.get(ConfigService<WorkerEnv, true>).get('WORKER_PORT', { infer: true }),
  );
}
await bootstrap();
