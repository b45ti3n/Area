import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  connections,
  DATABASE,
  type Database,
  subscriptions,
} from '@app/database';
import { and, eq, sql } from 'drizzle-orm';

export type Connection = typeof connections.$inferSelect;

/** A service the user subscribed to, with its connection if it has one. */
export interface UserService {
  serviceId: string;
  connection: Pick<
    Connection,
    'status' | 'accountLabel' | 'connectedAt'
  > | null;
}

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
            connectedAt: sql`now()`,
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

  /** The user's connection to the service, if there is one. */
  async find(
    userId: string,
    serviceId: string,
  ): Promise<Connection | undefined> {
    const [connection] = await this.db
      .select()
      .from(connections)
      .where(
        and(
          eq(connections.userId, userId),
          eq(connections.serviceId, serviceId),
        ),
      );
    return connection;
  }

  /** The user's subscriptions, each with its connection. */
  async listForUser(userId: string): Promise<UserService[]> {
    const rows = await this.db
      .select({
        serviceId: subscriptions.serviceId,
        status: connections.status,
        accountLabel: connections.accountLabel,
        connectedAt: connections.connectedAt,
      })
      .from(subscriptions)
      .leftJoin(connections, eq(connections.id, subscriptions.connectionId))
      .where(eq(subscriptions.userId, userId));
    return rows.map(({ serviceId, status, accountLabel, connectedAt }) => ({
      serviceId,
      connection:
        status === null || connectedAt === null
          ? null
          : { status, accountLabel, connectedAt },
    }));
  }

  /**
   * Deletes the user's connection to the service and returns it, or `undefined` when there
   * was none. The subscription stays, with no connection.
   */
  async delete(
    userId: string,
    serviceId: string,
  ): Promise<Connection | undefined> {
    const [connection] = await this.db
      .delete(connections)
      .where(
        and(
          eq(connections.userId, userId),
          eq(connections.serviceId, serviceId),
        ),
      )
      .returning();
    return connection;
  }

  /**
   * Stores the tokens of a refresh, unless the connection changed since `read` (a new
   * consent, or another refresh): those tokens are newer, so they stay. Undefined keeps the
   * refresh token already stored.
   */
  async updateTokens(
    read: ConnectionVersion,
    tokens: {
      accessTokenEnc: string;
      refreshTokenEnc: string | undefined;
      keyId: string;
      accessExpiresAt: Date;
    },
  ): Promise<void> {
    await this.db
      .update(connections)
      .set({
        accessTokenEnc: tokens.accessTokenEnc,
        refreshTokenEnc:
          tokens.refreshTokenEnc ?? sql`${connections.refreshTokenEnc}`,
        keyId: tokens.keyId,
        accessExpiresAt: tokens.accessExpiresAt,
      })
      .where(unchangedSince(read));
  }

  /**
   * The provider no longer accepts the tokens of `read`: the user has to connect the service
   * again. Does nothing if the connection changed since: the user may have just reconnected.
   */
  async markNeedsReauth(read: ConnectionVersion): Promise<void> {
    await this.db
      .update(connections)
      .set({ status: 'needs_reauth' })
      .where(unchangedSince(read));
  }
}

/**
 * A connection as it was read. Every consent and every refresh stores a new
 * `accessTokenEnc` (AES-GCM, random IV: never twice the same), so it tells whether the
 * connection changed since.
 */
export type ConnectionVersion = Pick<Connection, 'id' | 'accessTokenEnc'>;

function unchangedSince(read: ConnectionVersion) {
  return and(
    eq(connections.id, read.id),
    eq(connections.accessTokenEnc, read.accessTokenEnc),
  );
}
