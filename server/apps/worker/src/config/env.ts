import { oauthEnvShape } from '@app/oauth';
import { createEnvValidator, nodeEnvSchema, portSchema } from '@app/shared';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: nodeEnvSchema,
  /** Port of the worker's HTTP endpoint. Differs from API_PORT so both run side by side. */
  WORKER_PORT: portSchema(8082),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  /** How many runs one worker executes at the same time. */
  WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(64).default(4),
  /**
   * Whether this worker may hold the Discord Gateway connection, which pushes the Discord
   * Actions. Only one worker holds it at a time; the e2e tests switch it off.
   */
  DISCORD_GATEWAY_ENABLED: z.stringbool().default(true),
  /** The tokens of connected services, to act in the users' accounts. */
  ...oauthEnvShape,
});

export type WorkerEnv = z.infer<typeof envSchema>;

export const validateEnv = createEnvValidator(envSchema);
