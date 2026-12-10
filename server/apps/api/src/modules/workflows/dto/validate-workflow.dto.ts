import { z } from 'zod';
import { workflowDefinitionSchema } from './workflow-fields.schema.js';

export const validateWorkflowSchema = z.strictObject({
  definition: workflowDefinitionSchema,
});
export type ValidateWorkflowInput = z.infer<typeof validateWorkflowSchema>;
