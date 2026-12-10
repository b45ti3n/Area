import { Module } from '@nestjs/common';
import { ConnectionTokens } from './connection-tokens.js';
import { ConnectionsRepository } from './connections.repository.js';
import { GoogleOAuthClient } from './google/google-oauth.client.js';
import { OAuthFlowsRepository } from './oauth-flows.repository.js';
import { ServicesController } from './services.controller.js';
import { ServicesService } from './services.service.js';

@Module({
  controllers: [ServicesController],
  providers: [
    ServicesService,
    OAuthFlowsRepository,
    ConnectionsRepository,
    GoogleOAuthClient,
    ConnectionTokens,
  ],
  exports: [ConnectionTokens],
})
export class ServicesModule {}
