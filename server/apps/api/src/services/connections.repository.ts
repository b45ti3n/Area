import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  connections,
  DATABASE,
  type Database,
  subscriptions,
} from '@app/database';
import { sql } from 'drizzle-orm';

export interface SaveConnectionInput {
  userId: string;
  serviceId: string;
  accountLabel: string;
  accessTokenEnc: string;
  /** Undefined keeps the refresh token already stored, if any. */
  refreshTokenEnc: string | undefined;
  keyId: string;
  accessExpiresAt: Date;
}

@Injectable()
export class ConnectionsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /**
   * Creates the user's connection to the service, or replaces its tokens when it exists,
   * and subscribes the user to the service with it. Both writes happen together or not at all.
   */
  save(input: SaveConnectionInput): Promise<void> {
    return this.db.transaction(async (tx) => {
      const [connection] = await tx
        .insert(connections)
        .values({ id: randomUUID(), ...input, status: 'active' })
        .onConflictDoUpdate({
          target: [connections.userId, connections.serviceId],
          set: {
            accountLabel: input.accountLabel,
            accessTokenEnc: input.accessTokenEnc,
            refreshTokenEnc: sql`coalesce(excluded.refresh_token_enc, ${connections.refreshTokenEnc})`,
            keyId: input.keyId,
            accessExpiresAt: input.accessExpiresAt,
            status: 'active',
          },
        })
        .returning({ id: connections.id });
      if (!connection) throw new Error('The connection was not saved');

      await tx
        .insert(subscriptions)
        .values({
          userId: input.userId,
          serviceId: input.serviceId,
          connectionId: connection.id,
        })
        .onConflictDoUpdate({
          target: [subscriptions.userId, subscriptions.serviceId],
          set: { connectionId: connection.id },
        });
    });
  }
}
