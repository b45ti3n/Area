import { z } from 'zod';
import {
  workflowDefinitionSchema,
  workflowNameSchema,
} from './workflow-fields.schema.js';

export const createWorkflowSchema = z.strictObject({
  name: workflowNameSchema,
  definition: workflowDefinitionSchema,
});
export type CreateWorkflowInput = z.infer<typeof createWorkflowSchema>;
