import { Injectable } from '@nestjs/common';
import type {
  ActionPoller,
  Connector,
  ReactionHandler,
} from './connector.types.js';
import { discordConnector } from './discord/discord.connector.js';
import { gmailConnector } from './gmail/gmail.connector.js';
import { timerConnector } from './timer/timer.connector.js';

const CONNECTORS: Connector[] = [
  discordConnector,
  gmailConnector,
  timerConnector,
];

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

  /** Every connector, to compare with the catalogue. */
  list(): Connector[] {
    return [...this.connectors.values()];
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

  getPoller(serviceId: string, actionId: string): ActionPoller {
    const poller = this.get(serviceId).actions?.[actionId];
    if (!poller) {
      throw new Error(
        `The service ${serviceId} has no polled action ${actionId}`,
      );
    }
    return poller;
  }

  /** `[serviceId, actionId]` of every Action detected by polling. */
  polledActions(): [string, string][] {
    return this.list().flatMap((connector) =>
      Object.keys(connector.actions ?? {}).map((actionId): [string, string] => [
        connector.serviceId,
        actionId,
      ]),
    );
  }
}
