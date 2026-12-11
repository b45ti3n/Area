import { z } from 'zod';
import { dateTimeSchema } from '../../../common/schemas/date-time.js';
import { runStatusSchema } from '../../runs/dto/runs.responses.js';

const blockedBy = z
  .array(z.string())
  .describe('Services used but not usable now: the workflow does not run');

/** One entry of `GET /workflows`, without the definition. */
export const workflowSummarySchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    enabled: z.boolean(),
    trigger: z.object({ service: z.string(), action: z.string() }),
    services: z.array(z.string()),
    blockedBy,
    lastRun: z
      .object({
        id: z.uuid(),
        status: runStatusSchema,
        finishedAt: dateTimeSchema.nullable(),
      })
      .nullable(),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
  })
  .meta({ id: 'WorkflowSummary' });

export const workflowSummariesSchema = z.array(workflowSummarySchema);

/** A workflow with its definition: `GET`, `POST`, `PUT` and `PATCH`. */
export const workflowSchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    enabled: z.boolean(),
    version: z.int().min(1).describe('Sent back by `PUT`'),
    definition: z
      .record(z.string(), z.unknown())
      .describe('Nodes and edges, see docs/api.md §8'),
    blockedBy,
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
  })
  .meta({ id: 'Workflow' });

/** Answer of `POST /workflows/validate`. */
export const validWorkflowSchema = z.object({ valid: z.literal(true) });
