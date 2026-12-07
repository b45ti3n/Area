import { boolean, index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from './auth.js';

export const workflows = pgTable(
  'workflows',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    enabled: boolean('enabled').notNull().default(false),
    definition: jsonb('definition').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('workflows_user_idx').on(t.userId)],
);

export const workflowTriggers = pgTable(
  'workflow_triggers',
  {
    workflowId: uuid('workflow_id')
      .primaryKey()
      .references(() => workflows.id, { onDelete: 'cascade' }),
    serviceId: text('service_id').notNull(),
    actionId: text('action_id').notNull(),
    params: jsonb('params').notNull().default({}),
  },
  (t) => [index('workflow_triggers_action_idx').on(t.serviceId, t.actionId)],
);
