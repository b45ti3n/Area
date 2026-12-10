import { randomUUID } from 'node:crypto';
import type {
  NewLocalUser,
  UserAccount,
  UserProfile,
  UsersRepository,
} from '../../../users/users.repository.js';
import type { EmailVerificationTokensRepository } from '../email-verification-tokens.repository.js';
import type {
  NewRefreshToken,
  RefreshTokensRepository,
} from '../refresh-tokens.repository.js';

type PublicOf<T> = { [K in keyof T]: T[K] };

interface StoredUser extends UserAccount {
  createdAt: Date;
}

interface StoredVerificationToken {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
}

/** The three auth repositories over plain arrays, for unit tests. */
export class FakeAuthStore {
  readonly users: StoredUser[] = [];
  verificationTokens: StoredVerificationToken[] = [];
  readonly refreshTokens: NewRefreshToken[] = [];

  addUser(user: Partial<StoredUser> & Pick<StoredUser, 'email'>): StoredUser {
    const stored: StoredUser = {
      id: randomUUID(),
      locale: 'en',
      emailVerifiedAt: null,
      passwordHash: null,
      createdAt: new Date(),
      ...user,
    };
    this.users.push(stored);
    return stored;
  }

  readonly usersRepository: PublicOf<UsersRepository> = {
    findAccountByEmail: async (email) => {
      const user = this.users.find((u) => u.email.toLowerCase() === email);
      return user && { ...user };
    },
    createLocalUser: async ({
      email,
      locale,
      passwordHash,
      verification,
    }: NewLocalUser) => {
      if (this.users.some((u) => u.email.toLowerCase() === email))
        return undefined;
      const user = this.addUser({ email, locale, passwordHash });
      this.verificationTokens.push({
        userId: user.id,
        usedAt: null,
        ...verification,
      });
      return { id: user.id };
    },
    findProfile: async (id): Promise<UserProfile | undefined> => {
      const user = this.users.find((u) => u.id === id);
      return (
        user && {
          id: user.id,
          email: user.email,
          emailVerified: user.emailVerifiedAt !== null,
          locale: user.locale,
          hasPassword: user.passwordHash !== null,
          identities: [],
          createdAt: user.createdAt,
        }
      );
    },
  };

  readonly verificationTokensRepository: PublicOf<EmailVerificationTokensRepository> =
    {
      replace: async (userId, tokenHash, expiresAt) => {
        this.verificationTokens = this.verificationTokens.filter(
          (t) => t.userId !== userId || t.usedAt !== null,
        );
        this.verificationTokens.push({
          userId,
          tokenHash,
          expiresAt,
          usedAt: null,
        });
      },
      consume: async (tokenHash) => {
        const now = new Date();
        const token = this.verificationTokens.find(
          (t) =>
            t.tokenHash === tokenHash && t.usedAt === null && t.expiresAt > now,
        );
        if (!token) return false;
        token.usedAt = now;
        const user = this.users.find((u) => u.id === token.userId);
        if (user) user.emailVerifiedAt ??= now;
        this.verificationTokens = this.verificationTokens.filter(
          (t) => t.userId !== token.userId || t.usedAt !== null,
        );
        return true;
      },
    };

  readonly refreshTokensRepository: PublicOf<RefreshTokensRepository> = {
    create: async (token) => {
      this.refreshTokens.push(token);
    },
  };
}
