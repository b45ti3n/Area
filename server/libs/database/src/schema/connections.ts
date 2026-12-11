import { sql } from 'drizzle-orm';
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth.js';

export const connections = pgTable(
  'connections',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    serviceId: text('service_id').notNull(),
    accountLabel: text('account_label'),
    accessTokenEnc: text('access_token_enc').notNull(),
    refreshTokenEnc: text('refresh_token_enc'),
    keyId: text('key_id').notNull(),
    accessExpiresAt: timestamp('access_expires_at', { withTimezone: true }),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    /** The latest consent: set again each time the user connects the service. */
    connectedAt: timestamp('connected_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      'connections_status_check',
      sql`${t.status} IN ('active', 'needs_reauth', 'revoked')`,
    ),
    unique('connections_user_service_key').on(t.userId, t.serviceId),
    index('connections_key_idx').on(t.keyId),
  ],
);

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    serviceId: text('service_id').notNull(),
    connectionId: uuid('connection_id').references(() => connections.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique('subscriptions_user_service_key').on(t.userId, t.serviceId)],
);

export const oauthFlows = pgTable(
  'oauth_flows',
  {
    stateHash: text('state_hash').primaryKey(),
    purpose: text('purpose').notNull(),
    provider: text('provider').notNull(),
    /** The service a `connect` flow connects; null for a sign-in. Its callback must match. */
    serviceId: text('service_id'),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    client: text('client').notNull(),
    nonce: text('nonce'),
    codeVerifierEnc: text('code_verifier_enc'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'oauth_flows_purpose_check',
      sql`${t.purpose} IN ('login', 'connect')`,
    ),
    check('oauth_flows_client_check', sql`${t.client} IN ('web', 'mobile')`),
    check(
      'oauth_flows_service_check',
      sql`(${t.purpose} = 'connect') = (${t.serviceId} IS NOT NULL)`,
    ),
    index('oauth_flows_expires_idx').on(t.expiresAt),
  ],
);
