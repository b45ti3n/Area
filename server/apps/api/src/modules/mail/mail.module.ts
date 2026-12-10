import { ConfigService } from '@nestjs/config';
import { LogMailTransport, MailModule, SmtpTransport } from '@nestjs/mail';
import type { Env } from '../../config/env.validation.js';

/**
 * Sends over SMTP when `SMTP_URL` is set (Mailpit in development). Without it, which the
 * environment allows outside production only, mails are written to the log.
 */
export const AppMailModule = MailModule.forRootAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService<Env, true>) => {
    const smtpUrl = config.get('SMTP_URL', { infer: true });
    return {
      transport: smtpUrl
        ? new SmtpTransport({
            url: smtpUrl,
            startTls: config.get('SMTP_STARTTLS', { infer: true }),
          })
        : new LogMailTransport(),
      from: config.get('MAIL_FROM', { infer: true }),
    };
  },
});
