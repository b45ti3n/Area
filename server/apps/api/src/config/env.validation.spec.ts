import { validateEnv } from './env.validation.js';

const valid = {
  DATABASE_URL: 'postgresql://area:secret@localhost:5433/area',
  JWT_SECRET: 'x'.repeat(32),
  WEB_URL: 'http://localhost:8081/',
  MAIL_FROM: 'AREA <no-reply@localhost>',
};

describe('validateEnv', () => {
  it('accepts a development environment without SMTP, with defaults', () => {
    expect(validateEnv(valid)).toMatchObject({
      NODE_ENV: 'development',
      API_PORT: 8080,
      WEB_URL: 'http://localhost:8081',
    });
  });

  it('refuses a short JWT secret', () => {
    expect(() => validateEnv({ ...valid, JWT_SECRET: 'too-short' })).toThrow(
      /JWT_SECRET/,
    );
  });

  it('requires SMTP in production, so emails are never only logged there', () => {
    expect(() => validateEnv({ ...valid, NODE_ENV: 'production' })).toThrow(
      /SMTP_URL/,
    );
    expect(
      validateEnv({
        ...valid,
        NODE_ENV: 'production',
        SMTP_URL: 'smtps://u:p@smtp.example.com',
      }),
    ).toMatchObject({ NODE_ENV: 'production' });
  });

  it('accepts only the known STARTTLS modes', () => {
    expect(
      validateEnv({ ...valid, SMTP_STARTTLS: 'opportunistic' }),
    ).toMatchObject({ SMTP_STARTTLS: 'opportunistic' });
    expect(() => validateEnv({ ...valid, SMTP_STARTTLS: 'off' })).toThrow(
      /SMTP_STARTTLS/,
    );
  });
});
