import { z } from 'zod';
import { lengthBetween } from '../common/string-length.js';

/**
 * Request bodies. `definition` only has to be an object here: what is inside is checked by
 * `createDefinitionValidator`, which answers `workflow_invalid` instead of `validation_failed`.
 */

const name = z.string().trim().pipe(lengthBetween(1, 100));
const definition = z.record(z.string(), z.unknown());

export const createWorkflowSchema = z.strictObject({ name, definition });
export type CreateWorkflowInput = z.infer<typeof createWorkflowSchema>;

export const validateWorkflowSchema = z.strictObject({ definition });
export type ValidateWorkflowInput = z.infer<typeof validateWorkflowSchema>;

export const replaceWorkflowSchema = z.strictObject({
  name,
  version: z.int().min(1),
  definition,
});
export type ReplaceWorkflowInput = z.infer<typeof replaceWorkflowSchema>;

export const updateWorkflowSchema = z.strictObject({
  name: name.optional(),
  enabled: z.boolean().optional(),
});
export type UpdateWorkflowInput = z.infer<typeof updateWorkflowSchema>;
