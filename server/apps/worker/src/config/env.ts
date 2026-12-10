import { createEnvValidator, nodeEnvSchema, portSchema } from '@app/shared';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: nodeEnvSchema,
  /** Port of the worker's HTTP endpoint. Differs from API_PORT so both run side by side. */
  WORKER_PORT: portSchema(8082),
});

export type WorkerEnv = z.infer<typeof envSchema>;

export const validateEnv = createEnvValidator(envSchema);
