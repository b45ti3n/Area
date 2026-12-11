/** What a reaction gets besides its params. */
export interface ReactionContext {
  /**
   * A working access token of the workflow owner's connection to the service. Only
   * connectors with `auth` call it. Throws when the service is not connected.
   */
  accessToken(): Promise<string>;
  /**
   * Aborted when the node times out. Pass it to every request (`fetch(url, { signal })`):
   * a request still waiting is cancelled, so the reaction doesn't act in the service after
   * its node failed.
   */
  signal: AbortSignal;
}

export type ReactionHandler = (
  params: Record<string, unknown>,
  context: ReactionContext,
) => Promise<Record<string, unknown>>;

/** One occurrence of an Action: `key` identifies it, so it never starts a run twice. */
export interface TriggerEvent {
  key: string;
  payload: Record<string, unknown>;
}

/**
 * Detects an Action by polling. Gets the trigger's `params` and the `cursor` it returned
 * last time (`null` on the first poll after the trigger was enabled or changed), and
 * returns the new events with the cursor to keep.
 */
export type ActionPoller = (
  params: Record<string, unknown>,
  cursor: unknown,
  now: Date,
) => Promise<{ events: TriggerEvent[]; cursor: unknown }>;

/** How the user connects a service with OAuth 2.0. */
export interface ConnectorAuth {
  /** Who issues the tokens: an id of `@app/oauth`'s providers. */
  provider: 'google';
  /** What the Actions and REActions need. The connection is refused without all of them. */
  scopes: string[];
}

export type Connector = {
  serviceId: string;
  /** Present when the user must connect the service; absent when it needs no account. */
  auth?: ConnectorAuth;
  /** One poller per Action id: `{ schedule: ... }`. */
  actions?: Record<string, ActionPoller>;
  reactions: Record<string, ReactionHandler>;
};
