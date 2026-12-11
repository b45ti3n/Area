import { z } from 'zod';
import { dateTimeSchema } from '../../../common/schemas/date-time.js';

export const runStatusSchema = z.enum([
  'pending',
  'running',
  'succeeded',
  'failed',
]);

/** Fields of a run in the list and in its detail. */
const runFields = {
  id: z.uuid(),
  workflowId: z.uuid(),
  workflowName: z.string(),
  status: runStatusSchema,
  test: z.boolean().describe('Always `false` until test runs exist'),
  queuedAt: dateTimeSchema,
  startedAt: dateTimeSchema.nullable(),
  finishedAt: dateTimeSchema.nullable(),
  error: z
    .object({ nodeId: z.string().nullable(), message: z.string() })
    .nullable()
    .describe('`null` unless the run failed'),
};

const runSchema = z.object(runFields).meta({ id: 'Run' });

/** Answer of `GET /runs`. */
export const runsPageSchema = z
  .object({
    items: z.array(runSchema),
    nextCursor: z.string().nullable().describe('`null` on the last page'),
  })
  .meta({ id: 'RunsPage' });

/** One node of a run. A field without a value is left out. */
const runNodeSchema = z
  .object({
    nodeId: z.string(),
    type: z.enum(['trigger', 'reaction', 'condition']),
    status: z.enum(['succeeded', 'failed', 'skipped']),
    input: z.unknown().optional(),
    output: z.unknown().optional(),
    error: z.string().optional(),
    startedAt: dateTimeSchema.optional(),
    finishedAt: dateTimeSchema.optional(),
  })
  .meta({ id: 'RunNode' });

/** Answer of `GET /runs/{runId}`. */
export const runDetailSchema = z
  .object({
    ...runFields,
    triggerPayload: z.unknown(),
    nodes: z.array(runNodeSchema).describe('In execution order'),
  })
  .meta({ id: 'RunDetail' });
