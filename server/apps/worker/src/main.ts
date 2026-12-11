import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'nestjs-pino';
import type { WorkerEnv } from './config/env.js';
import { WorkerModule } from './worker.module.js';

async function bootstrap() {
  const app = await NestFactory.create(WorkerModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();
  await app.listen(
    app.get(ConfigService<WorkerEnv, true>).get('WORKER_PORT', { infer: true }),
  );
}
await bootstrap();
