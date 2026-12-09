import {
  ConfigurableModuleBuilder,
  Inject,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema/index.js';
import { DATABASE, type Database } from './database.js';

export interface DatabaseModuleOptions {
  /** `postgresql://user:password@host:port/database` */
  url: string;
}

const PG_POOL = Symbol('PG_POOL');

const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN } =
  new ConfigurableModuleBuilder<DatabaseModuleOptions>()
    .setClassMethodName('forRoot')
    .setExtras({ isGlobal: true }, (definition, extras) => ({
      ...definition,
      global: extras.isGlobal,
    }))
    .build();

/**
 * Connects to PostgreSQL and provides the Drizzle client under the `DATABASE` token.
 * The pool is closed when the application shuts down.
 */
@Module({
  providers: [
    {
      provide: PG_POOL,
      inject: [MODULE_OPTIONS_TOKEN],
      useFactory: (options: DatabaseModuleOptions) =>
        new pg.Pool({ connectionString: options.url }),
    },
    {
      provide: DATABASE,
      inject: [PG_POOL],
      useFactory: (pool: pg.Pool): Database =>
        drizzle({ client: pool, schema }),
    },
  ],
  exports: [DATABASE],
})
export class DatabaseModule
  extends ConfigurableModuleClass
  implements OnApplicationShutdown
{
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {
    super();
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
