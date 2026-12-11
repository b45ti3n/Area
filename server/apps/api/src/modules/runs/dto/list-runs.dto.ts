import { z } from 'zod';

/** Query of `GET /runs`. Query parameters are text: `limit` is converted to a number. */
export const listRunsSchema = z.strictObject({
  workflowId: z.uuid().optional(),
  status: z.enum(['pending', 'running', 'succeeded', 'failed']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().max(200).optional(),
});
export type ListRunsQuery = z.infer<typeof listRunsSchema>;
