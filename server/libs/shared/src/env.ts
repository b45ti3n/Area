import { z } from 'zod';

/**
 * The repository's root `.env`, shared with Docker Compose. Relative to the working
 * directory: the pnpm scripts run from `server/`. Absent in Docker, where the containers
 * get their environment from Compose.
 */
export const ROOT_ENV_FILE = '../.env';

/** `NODE_ENV`, shared by every app. */
export const nodeEnvSchema = z
  .enum(['development', 'test', 'production'])
  .default('development');

/** A TCP port read from the environment, with the app's default. */
export function portSchema(defaultPort: number) {
  return z.coerce.number().int().min(1).max(65535).default(defaultPort);
}

/**
 * For `ConfigModule.forRoot({ validate })`: the app refuses to start with a wrong
 * environment, and reads it only through `ConfigService`, never `process.env`.
 */
export function createEnvValidator<T extends z.ZodType>(schema: T) {
  return (raw: Record<string, unknown>): z.output<T> => {
    const result = schema.safeParse(raw);
    if (!result.success) {
      throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
    }
    return result.data;
  };
}
