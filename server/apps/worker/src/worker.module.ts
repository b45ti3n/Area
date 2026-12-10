import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { loggerParams, ROOT_ENV_FILE } from '@app/shared';
import { LoggerModule } from 'nestjs-pino';
import { validateEnv, type WorkerEnv } from './config/env.js';
import { WorkerController } from './worker.controller.js';
import { WorkerService } from './worker.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ROOT_ENV_FILE,
      // ${VAR} in a value is replaced by VAR: DATABASE_URL is built from POSTGRES_*.
      expandVariables: true,
      validate: validateEnv,
    }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<WorkerEnv, true>) =>
        loggerParams(config.get('NODE_ENV', { infer: true })),
    }),
  ],
  controllers: [WorkerController],
  providers: [WorkerService],
})
export class WorkerModule {}
