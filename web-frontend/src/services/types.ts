export interface ServiceAuth {
  type: 'oauth2' | 'none';
  provider?: string;
}

export interface CatalogNode {
  id: string;
  name: string;
  description: string;
}

export interface ServiceDefinition {
  id: string;
  name: string;
  description: string;
  auth: ServiceAuth;
  actions: CatalogNode[];
  reactions: CatalogNode[];
}

export interface Catalog {
  version: string;
  services: ServiceDefinition[];
}

export interface ServiceConnection {
  status: 'active' | 'needs_reauth';
  accountLabel: string | null;
  connectedAt: string;
}

export interface ServiceState {
  id: string;
  subscribed: boolean;
  connection: ServiceConnection | null;
}
