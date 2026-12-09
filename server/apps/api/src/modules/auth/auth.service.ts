import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Mailer } from '@nestjs/mail';
import { randomUUID } from 'node:crypto';
import { ApiError } from '../../common/errors/api-error.js';
import type { Env } from '../../config/env.validation.js';
import { AccountExistsMail } from '../mail/templates/account-exists.mail.js';
import { VerifyEmailMail } from '../mail/templates/verify-email.mail.js';
import { type Locale, UsersRepository } from '../users/users.repository.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  EMAIL_VERIFICATION_TTL_MS,
  REFRESH_TOKEN_TTL_MS,
} from './auth.constants.js';
import type { LoginInput } from './dto/login.dto.js';
import type { RegisterInput } from './dto/register.dto.js';
import { EmailVerificationTokensRepository } from './repositories/email-verification-tokens.repository.js';
import { PasswordHasher } from '../../common/cipher/password-hasher.js';
import { RefreshTokensRepository } from './repositories/refresh-tokens.repository.js';
import { generateToken, hashToken } from '../../common/cipher/tokens.js';
import type { AccessTokenPayload } from '../../common/interfaces/jwt-payload.interface.js';

export interface SignedIn {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly webUrl: string;

  constructor(
    private readonly users: UsersRepository,
    private readonly verificationTokens: EmailVerificationTokensRepository,
    private readonly refreshTokens: RefreshTokensRepository,
    private readonly hasher: PasswordHasher,
    private readonly jwt: JwtService,
    private readonly mailer: Mailer,
    config: ConfigService<Env, true>,
  ) {
    this.webUrl = config.get('WEB_URL', { infer: true });
  }

  /**
   * Creates the account and emails a verification link. When the email is taken, nothing
   * changes and a different email goes out, so the caller can't tell the cases apart: the
   * response is the same, and the password is hashed in every case for the same timing.
   */
  async register({ email, password, locale }: RegisterInput): Promise<void> {
    const passwordHash = await this.hasher.hash(password);
    const verification = this.newVerificationToken();

    const created = await this.users.createLocalUser({
      email,
      locale,
      passwordHash,
      verification: {
        tokenHash: verification.hash,
        expiresAt: verification.expiresAt,
      },
    });
    if (created) {
      this.sendVerificationEmail(email, locale, verification.token);
      return;
    }

    const existing = await this.users.findAccountByEmail(email);
    if (!existing) return; // Deleted in between: nothing to tell anyone.

    if (existing.emailVerifiedAt === null && existing.passwordHash !== null) {
      // Not confirmed yet: a fresh link. The stored password stays, so registering again
      // can't take over an account that is waiting for its owner.
      await this.verificationTokens.replace(
        existing.id,
        verification.hash,
        verification.expiresAt,
      );
      this.sendVerificationEmail(
        existing.email,
        existing.locale,
        verification.token,
      );
    } else {
      this.sendInBackground(
        this.mailer.send(AccountExistsMail, {
          to: existing.email,
          locale: existing.locale,
          data: { webUrl: this.webUrl },
        }),
      );
    }
  }

  async verifyEmail(token: string): Promise<void> {
    const used = await this.verificationTokens.consume(hashToken(token));
    if (!used) {
      throw new ApiError(
        400,
        'invalid_token',
        'Unknown, used or expired token',
      );
    }
  }

  /**
   * The password is checked before the verification state, so `email_not_verified` only
   * answers someone who knows the password. An unknown email costs the same time as a
   * wrong password.
   */
  async login({ email, password, client }: LoginInput): Promise<SignedIn> {
    const account = await this.users.findAccountByEmail(email);
    const passwordHash = account?.passwordHash;

    let valid = false;
    if (passwordHash) {
      valid = await this.hasher.verify(passwordHash, password);
    } else {
      await this.hasher.verifyNothing(password);
    }
    if (!account || !valid) {
      throw new ApiError(
        401,
        'invalid_credentials',
        'Email or password is wrong',
      );
    }
    if (account.emailVerifiedAt === null) {
      throw new ApiError(
        403,
        'email_not_verified',
        'Email address is not confirmed yet',
      );
    }

    const payload: AccessTokenPayload = { sub: account.id };
    const accessToken = await this.jwt.signAsync(payload);

    const refreshToken = generateToken();
    const refreshTokenExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
    await this.refreshTokens.create({
      userId: account.id,
      familyId: randomUUID(),
      tokenHash: hashToken(refreshToken),
      client,
      expiresAt: refreshTokenExpiresAt,
    });

    return {
      accessToken,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      refreshToken,
      refreshTokenExpiresAt,
    };
  }

  private newVerificationToken() {
    const token = generateToken();
    return {
      token,
      hash: hashToken(token),
      expiresAt: new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS),
    };
  }

  private sendVerificationEmail(
    to: string,
    locale: Locale,
    token: string,
  ): void {
    const link = new URL(`${this.webUrl}/verify-email`);
    link.searchParams.set('token', token);
    this.sendInBackground(
      this.mailer.send(VerifyEmailMail, {
        to,
        locale,
        data: { link: link.toString() },
      }),
    );
  }

  /**
   * The response doesn't wait for the mail: it would reveal which branch ran, and SMTP
   * retries could hold it for seconds. A failure is logged, without the message; the user
   * can register again to get a new link.
   */
  private sendInBackground(sending: Promise<unknown>): void {
    sending.catch((error: unknown) => {
      this.logger.error(
        `Could not send an email: ${error instanceof Error ? error.message : String(error)}`,
      );
    });
  }
}
