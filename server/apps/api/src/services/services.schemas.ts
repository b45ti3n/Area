import { z } from 'zod';

/** Body of `POST /services/{serviceId}/connection/authorize`. */
export const authorizeSchema = z.strictObject({
  client: z.enum(['web', 'mobile']),
});
export type AuthorizeInput = z.infer<typeof authorizeSchema>;
