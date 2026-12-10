import { Inject, Injectable } from '@nestjs/common';
import { DATABASE, type Database, oauthFlows } from '@app/database';
import { eq } from 'drizzle-orm';

export type OAuthFlow = typeof oauthFlows.$inferSelect;

@Injectable()
export class OAuthFlowsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Stores a flow started by the authorize route. */
  async create(flow: typeof oauthFlows.$inferInsert): Promise<void> {
    await this.db.insert(oauthFlows).values(flow);
  }

  /**
   * Finds the flow of this state and deletes it in the same query, so a state works only
   * once. Returns undefined when no flow has this state. The caller checks the expiry.
   */
  async consume(stateHash: string): Promise<OAuthFlow | undefined> {
    const [flow] = await this.db
      .delete(oauthFlows)
      .where(eq(oauthFlows.stateHash, stateHash))
      .returning();
    return flow;
  }
}
