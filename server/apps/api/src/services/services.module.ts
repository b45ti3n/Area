import { Module } from '@nestjs/common';
import { OAuthFlowsRepository } from './oauth-flows.repository.js';
import { ServicesController } from './services.controller.js';
import { ServicesService } from './services.service.js';

@Module({
  controllers: [ServicesController],
  providers: [ServicesService, OAuthFlowsRepository],
})
export class ServicesModule {}
