import type { INestApplication } from '@nestjs/common';
import {
  InMemoryMailTransport,
  MailTransport,
  type SentMail,
  type SentMailQuery,
} from '@nestjs/mail';
import { Test } from '@nestjs/testing';
import pg from 'pg';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { CatalogService } from '../src/modules/catalog/catalog.service.js';
import type { Catalog } from '../src/modules/catalog/catalog.types.js';

export interface TestApp {
  app: INestApplication<App>;
  mailbox: InMemoryMailTransport;
  /** Direct access to the test database, to look at or change what the API stored. */
  db: pg.Pool;
  /** Empties the database and the mailbox. */
  reset(): Promise<void>;
  close(): Promise<void>;
  /** Mails leave after the response: waits for the one expected. */
  sentMail(query: SentMailQuery): Promise<SentMail>;
}

/** `catalog` replaces the real catalogue, for services it doesn't have yet. */
export async function createTestApp(
  options: { catalog?: Catalog } = {},
): Promise<TestApp> {
  const mailbox = new InMemoryMailTransport();
  let builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MailTransport)
    .useValue(mailbox);
  const { catalog } = options;
  if (catalog) {
    builder = builder
      .overrideProvider(CatalogService)
      .useValue({ getCatalog: () => catalog });
  }
  const moduleRef = await builder.compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>({
    logger: ['error'],
  });
  configureApp(app);
  await app.init();

  const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });

  return {
    app,
    mailbox,
    db,
    async reset() {
      await db.query('TRUNCATE users CASCADE');
      mailbox.clear();
    },
    async close() {
      await app.close();
      await db.end();
    },
    sentMail: (query) => vi.waitFor(() => mailbox.assertSent(query)),
  };
}
