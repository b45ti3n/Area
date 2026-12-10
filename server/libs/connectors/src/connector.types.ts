export type ReactionHandler = (
  params: Record<string, unknown>,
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

export type Connector = {
  serviceId: string;
  /** One poller per Action id: `{ schedule: ... }`. */
  actions?: Record<string, ActionPoller>;
  reactions: Record<string, ReactionHandler>;
};
