import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { workflows } from './workflows.js';

export const hookState = pgTable('hook_state', {
  workflowId: uuid('workflow_id')
    .primaryKey()
    .references(() => workflows.id, { onDelete: 'cascade' }),
  cursor: jsonb('cursor'),
  lastPolledAt: timestamp('last_polled_at', { withTimezone: true }),
});

export const hookEvents = pgTable(
  'hook_events',
  {
    workflowId: uuid('workflow_id')
      .notNull()
      .references(() => workflows.id, { onDelete: 'cascade' }),
    eventKey: text('event_key').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.workflowId, t.eventKey] }),
    index('hook_events_created_idx').on(t.createdAt),
  ],
);

export const runs = pgTable(
  'runs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workflowId: uuid('workflow_id')
      .notNull()
      .references(() => workflows.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('pending'),
    triggerPayload: jsonb('trigger_payload').notNull(),
    errorNodeId: text('error_node_id'),
    errorMessage: text('error_message'),
    queuedAt: timestamp('queued_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    startedAt: timestamp('started_at', { withTimezone: true }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (t) => [
    check(
      'runs_status_check',
      sql`${t.status} IN ('pending', 'running', 'succeeded', 'failed')`,
    ),
    index('runs_history_idx').on(t.workflowId, t.queuedAt.desc()),
  ],
);

export const nodeRuns = pgTable(
  'node_runs',
  {
    runId: uuid('run_id')
      .notNull()
      .references(() => runs.id, { onDelete: 'cascade' }),
    nodeId: text('node_id').notNull(),
    seq: integer('seq').notNull(),
    nodeType: text('node_type').notNull(),
    status: text('status').notNull(),
    input: jsonb('input'),
    output: jsonb('output'),
    error: text('error'),
    /** Null for a skipped node, which never started. */
    startedAt: timestamp('started_at', { withTimezone: true }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.runId, t.nodeId] }),
    check(
      'node_runs_status_check',
      sql`${t.status} IN ('succeeded', 'failed', 'skipped')`,
    ),
  ],
);
