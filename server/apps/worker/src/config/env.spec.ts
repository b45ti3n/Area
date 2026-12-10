import { validateEnv } from './env.js';

describe('worker validateEnv', () => {
  it('defaults to development on port 8082', () => {
    expect(validateEnv({})).toEqual({
      NODE_ENV: 'development',
      WORKER_PORT: 8082,
    });
  });

  it('reads the port from the environment', () => {
    expect(validateEnv({ WORKER_PORT: '9000' })).toMatchObject({
      WORKER_PORT: 9000,
    });
  });

  it('refuses a port that is not one', () => {
    expect(() => validateEnv({ WORKER_PORT: 'abc' })).toThrow(/WORKER_PORT/);
    expect(() => validateEnv({ WORKER_PORT: '70000' })).toThrow(/WORKER_PORT/);
  });
});
