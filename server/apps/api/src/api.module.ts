import { Module } from '@nestjs/common';
import { CatalogModule } from './catalog/catalog.module.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { DatabaseModule } from '@app/database';
import { ROOT_ENV_FILE } from '@app/shared';
import { AuthModule } from './auth/auth.module.js';
import { ProblemDetailsFilter } from './common/problem-details.filter.js';
import { SchemaValidationPipe } from './common/validation.js';
import { type Env, validateEnv } from './config/env.js';
import { AppMailModule } from './mail/mail.setup.js';
import { MeModule } from './me/me.module.js';
import { ServicesModule } from './services/services.module.js';
import { WorkflowsModule } from './workflows/workflows.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ROOT_ENV_FILE,
      // ${VAR} in a value is replaced by VAR: DATABASE_URL is built from POSTGRES_*.
      expandVariables: true,
      validate: validateEnv,
    }),
    DatabaseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        url: config.get('DATABASE_URL', { infer: true }),
      }),
    }),
    AppMailModule,
    AuthModule,
    MeModule,
    CatalogModule,
    WorkflowsModule,
    ServicesModule,
  ],
  providers: [
    { provide: APP_PIPE, useClass: SchemaValidationPipe },
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  ],
})
export class ApiModule {}
