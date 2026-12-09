export type ReactionHandler = (
  params: Record<string, unknown>,
) => Promise<Record<string, unknown>>;

export type Connector = {
  serviceId: string;
  reactions: Record<string, ReactionHandler>;
};
