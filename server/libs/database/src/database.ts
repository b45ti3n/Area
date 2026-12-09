import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema/index.js';

/** The injection token of the Drizzle client: `@Inject(DATABASE) db: Database`. */
export const DATABASE = Symbol('DATABASE');

export type Database = NodePgDatabase<typeof schema>;

/** What a callback of `db.transaction()` receives. */
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
