import type { INestApplication } from '@nestjs/common';
import {
  InMemoryMailTransport,
  MailTransport,
  type SentMail,
  type SentMailQuery,
} from '@nestjs/mail';
import { Test } from '@nestjs/testing';
import {
  getStorageToken,
  type ThrottlerStorage,
  ThrottlerStorageService,
} from '@nestjs/throttler';
import pg from 'pg';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

export interface TestApp {
  app: INestApplication<App>;
  mailbox: InMemoryMailTransport;
  /** Direct access to the test database, to look at or change what the API stored. */
  db: pg.Pool;
  /** Empties the database, the mailbox and the rate limit counters. */
  reset(): Promise<void>;
  close(): Promise<void>;
  /** Mails leave after the response: waits for the one expected. */
  sentMail(query: SentMailQuery): Promise<SentMail>;
}

/** The throttler's in-memory counters, which a test can empty. */
class ResettableThrottlerStorage implements ThrottlerStorage {
  private counters = new ThrottlerStorageService();

  increment(...args: Parameters<ThrottlerStorage['increment']>) {
    return this.counters.increment(...args);
  }

  reset(): void {
    this.counters.onApplicationShutdown();
    this.counters = new ThrottlerStorageService();
  }

  onApplicationShutdown(): void {
    this.counters.onApplicationShutdown();
  }
}

export async function createTestApp(): Promise<TestApp> {
  const mailbox = new InMemoryMailTransport();
  const rateLimits = new ResettableThrottlerStorage();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MailTransport)
    .useValue(mailbox)
    .overrideProvider(getStorageToken())
    .useValue(rateLimits)
    .compile();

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
      rateLimits.reset();
    },
    async close() {
      await app.close();
      await db.end();
    },
    sentMail: (query) => vi.waitFor(() => mailbox.assertSent(query)),
  };
}
