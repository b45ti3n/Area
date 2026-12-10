import { z } from 'zod';
import { workflowNameSchema } from './workflow-fields.schema.js';

export const updateWorkflowSchema = z.strictObject({
  name: workflowNameSchema.optional(),
  enabled: z.boolean().optional(),
});
export type UpdateWorkflowInput = z.infer<typeof updateWorkflowSchema>;
