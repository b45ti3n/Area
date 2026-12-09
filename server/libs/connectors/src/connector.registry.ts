import { Injectable } from '@nestjs/common';
import type { Connector, ReactionHandler } from './connector.types.js';
import { discordConnector } from './discord.connector.js';

const CONNECTORS: Connector[] = [discordConnector];

@Injectable()
export class ConnectorRegistry {
  private readonly connectors = new Map<string, Connector>();

  constructor() {
    for (const connector of CONNECTORS) {
      if (this.connectors.has(connector.serviceId)) {
        throw new Error(
          `Two connectors for the service ${connector.serviceId}`,
        );
      }
      this.connectors.set(connector.serviceId, connector);
    }
  }

  get(serviceId: string): Connector {
    const connector = this.connectors.get(serviceId);
    if (!connector) {
      throw new Error(`No connector for the service ${serviceId}`);
    }
    return connector;
  }

  getReaction(serviceId: string, reactionId: string): ReactionHandler {
    const reaction = this.get(serviceId).reactions[reactionId];
    if (!reaction) {
      throw new Error(`The service ${serviceId} has no reaction ${reactionId}`);
    }
    return reaction;
  }
}
