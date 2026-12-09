export type ConditionOperator = {
  id: string;
  name: string;
  operands: 1 | 2;
};

export type ReactionDefinition = {
  id: string;
  name: string;
  description: string;
  params: {
    type: string;
    properties: Record<string, unknown>;
    required: string[];
  };
  outputs: Record<string, unknown>;
};

export type ActionDefinition = {
  id: string;
  name: string;
  description: string;
  detection: 'polling' | 'webhook';
  params: {
    type: string;
    properties: Record<string, unknown>;
    required: string[];
  };
  outputs: Record<string, unknown>;
  example?: Record<string, unknown>;
};

export type ServiceDefinition = {
  id: string;
  name: string;
  description: string;
  auth: {
    type: 'oauth2' | 'none';
    provider?: string;
  };
  actions: ActionDefinition[];
  reactions: ReactionDefinition[];
};

export type Catalog = {
  version: string;
  services: ServiceDefinition[];
  conditionOperators: ConditionOperator[];
};
