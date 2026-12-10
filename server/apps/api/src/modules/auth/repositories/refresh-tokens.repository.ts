import { Inject, Injectable } from '@nestjs/common';
import { DATABASE, type Database, refreshTokens } from '@app/database';

export type Client = 'web' | 'mobile';

export interface NewRefreshToken {
  userId: string;
  familyId: string;
  tokenHash: string;
  client: Client;
  expiresAt: Date;
}

@Injectable()
export class RefreshTokensRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async create(token: NewRefreshToken): Promise<void> {
    await this.db.insert(refreshTokens).values(token);
  }
}
