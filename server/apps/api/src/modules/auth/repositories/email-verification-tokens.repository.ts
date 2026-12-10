import { Inject, Injectable } from '@nestjs/common';
import {
  DATABASE,
  type Database,
  emailVerificationTokens,
  users,
} from '@app/database';
import { and, eq, gt, isNull, sql } from 'drizzle-orm';

@Injectable()
export class EmailVerificationTokensRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Stores a new token for the user and invalidates the ones it had not used. */
  replace(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    return this.db.transaction(async (tx) => {
      await tx
        .delete(emailVerificationTokens)
        .where(
          and(
            eq(emailVerificationTokens.userId, userId),
            isNull(emailVerificationTokens.usedAt),
          ),
        );
      await tx
        .insert(emailVerificationTokens)
        .values({ userId, tokenHash, expiresAt });
    });
  }

  /**
   * Uses the token, if it exists, is not used and has not expired: marks it used, confirms
   * the user's email and invalidates the user's other tokens. The update is atomic, so a
   * token works only once even when two requests carry it at the same time.
   * Returns false when the token cannot be used.
   */
  consume(tokenHash: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [token] = await tx
        .update(emailVerificationTokens)
        .set({ usedAt: sql`now()` })
        .where(
          and(
            eq(emailVerificationTokens.tokenHash, tokenHash),
            isNull(emailVerificationTokens.usedAt),
            gt(emailVerificationTokens.expiresAt, sql`now()`),
          ),
        )
        .returning({ userId: emailVerificationTokens.userId });
      if (!token) return false;

      await tx
        .update(users)
        .set({
          emailVerifiedAt: sql`coalesce(${users.emailVerifiedAt}, now())`,
        })
        .where(eq(users.id, token.userId));
      await tx
        .delete(emailVerificationTokens)
        .where(
          and(
            eq(emailVerificationTokens.userId, token.userId),
            isNull(emailVerificationTokens.usedAt),
          ),
        );
      return true;
    });
  }
}
