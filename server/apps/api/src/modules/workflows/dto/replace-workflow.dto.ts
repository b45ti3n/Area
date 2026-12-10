import { z } from 'zod';
import {
  workflowDefinitionSchema,
  workflowNameSchema,
} from './workflow-fields.schema.js';

export const replaceWorkflowSchema = z.strictObject({
  name: workflowNameSchema,
  version: z.int().min(1),
  definition: workflowDefinitionSchema,
});
export type ReplaceWorkflowInput = z.infer<typeof replaceWorkflowSchema>;
