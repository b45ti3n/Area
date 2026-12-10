import { validateEnv } from './env.js';

const DATABASE_URL = 'postgresql://area:secret@localhost:5433/area';

describe('worker validateEnv', () => {
  it('defaults to development on port 8082, running 4 runs at a time', () => {
    expect(validateEnv({ DATABASE_URL })).toEqual({
      NODE_ENV: 'development',
      WORKER_PORT: 8082,
      DATABASE_URL,
      WORKER_CONCURRENCY: 4,
    });
  });

  it('reads the port and the concurrency from the environment', () => {
    expect(
      validateEnv({
        DATABASE_URL,
        WORKER_PORT: '9000',
        WORKER_CONCURRENCY: '2',
      }),
    ).toMatchObject({ WORKER_PORT: 9000, WORKER_CONCURRENCY: 2 });
  });

  it('refuses a port that is not one', () => {
    expect(() => validateEnv({ DATABASE_URL, WORKER_PORT: 'abc' })).toThrow(
      /WORKER_PORT/,
    );
    expect(() => validateEnv({ DATABASE_URL, WORKER_PORT: '70000' })).toThrow(
      /WORKER_PORT/,
    );
  });

  it('needs a PostgreSQL URL', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL/);
    expect(() =>
      validateEnv({ DATABASE_URL: 'mysql://localhost/area' }),
    ).toThrow(/DATABASE_URL/);
  });

  it('refuses a concurrency below 1', () => {
    expect(() =>
      validateEnv({ DATABASE_URL, WORKER_CONCURRENCY: '0' }),
    ).toThrow(/WORKER_CONCURRENCY/);
  });
});
