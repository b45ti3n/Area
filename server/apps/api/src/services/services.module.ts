import { ConnectorsModule } from '@app/connectors';
import { OAuthModule } from '@app/oauth';
import { Module } from '@nestjs/common';
import { CatalogModule } from '../modules/catalog/catalog.module.js';
import { OAuthFlowsRepository } from './oauth-flows.repository.js';
import { ServiceOptionsService } from './service-options.service.js';
import { ServicesController } from './services.controller.js';
import { ServicesService } from './services.service.js';

@Module({
  imports: [OAuthModule, CatalogModule, ConnectorsModule],
  controllers: [ServicesController],
  providers: [ServicesService, ServiceOptionsService, OAuthFlowsRepository],
})
export class ServicesModule {}
