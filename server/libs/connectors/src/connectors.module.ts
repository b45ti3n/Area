import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CONNECTOR_SECRETS, ConnectorRegistry } from './connector.registry.js';
import type { ConnectorSecrets } from './connector.types.js';

/** The connectors. Reads the app's secrets from the global `ConfigService`, when there is one. */
@Module({
  providers: [
    {
      provide: CONNECTOR_SECRETS,
      inject: [{ token: ConfigService, optional: true }],
      useFactory: (config?: ConfigService): ConnectorSecrets => ({
        discordBotToken: config?.get<string>('DISCORD_BOT_TOKEN'),
      }),
    },
    ConnectorRegistry,
  ],
  exports: [ConnectorRegistry],
})
export class ConnectorsModule {}
