import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { loadTestEnv } from './test-env.js';

/** Brings the test database to the latest schema, once per run. */
export default async function setup(): Promise<void> {
  const pool = new pg.Pool({ connectionString: loadTestEnv() });
  try {
    await migrate(drizzle({ client: pool }), { migrationsFolder: './drizzle' });
  } finally {
    await pool.end();
  }
}
